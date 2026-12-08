import "server-only";

import {
  APIError,
  createAuthMiddleware,
  getAuthoritativeSessionFromCtx,
  isAPIError
} from "better-auth/api";
import { randomUUID } from "node:crypto";
import { writeAuditLogReliable } from "@/modules/audit/server/audit.service";
import {
  getAdminAuditEvent,
  getAuthSecurityAuditEvent,
  getOrganizationAuditEvent
} from "@/modules/auth/audit-events";
import { getBillingAuditEvent } from "@/modules/billing/audit-events";
import { env } from "@/env";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import {
  findSoleOwnedOrganizations,
  findValidInvitationForSignUp
} from "@/modules/organizations/server/organization.service";

type UnknownRecord = Record<string, unknown>;

function asRecord(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function rolesContainAdmin(value: unknown) {
  const roles = Array.isArray(value) ? value : [value];
  return roles.some(
    (role) =>
      typeof role === "string" &&
      role
        .split(",")
        .map((item) => item.trim())
        .includes("admin")
  );
}

function requestSucceeded(returned: unknown) {
  if (isAPIError(returned)) return false;
  return !(returned instanceof Response) || returned.ok;
}

async function returnedRecord(returned: unknown) {
  if (returned instanceof Response) {
    try {
      return asRecord(await returned.clone().json());
    } catch {
      return {};
    }
  }
  return asRecord(returned);
}

async function resolveAuditTarget(
  event: NonNullable<ReturnType<typeof getAdminAuditEvent>>,
  rawBody: unknown,
  returned: unknown,
  activeOrganizationId?: string | null
) {
  const body = asRecord(rawBody);
  const response = await returnedRecord(returned);
  const responseMember = asRecord(response.member);
  const responseUser = asRecord(response.user);
  let resourceId =
    event.resourceId ??
    stringValue(response.id) ??
    stringValue(responseMember.id) ??
    stringValue(responseUser.id);
  let organizationId =
    event.organizationId ??
    stringValue(body.organizationId) ??
    stringValue(response.organizationId) ??
    stringValue(responseMember.organizationId);

  const invitationId = stringValue(body.invitationId);
  const memberId =
    stringValue(body.memberId) ?? stringValue(body.memberIdOrEmail);
  const teamId = stringValue(body.teamId);

  if (!organizationId && invitationId) {
    const invitation = await db.invitation.findUnique({
      where: { id: invitationId },
      select: { organizationId: true }
    });
    organizationId = invitation?.organizationId;
  }
  if (!organizationId && memberId && !memberId.includes("@")) {
    const member = await db.member.findUnique({
      where: { id: memberId },
      select: { organizationId: true }
    });
    organizationId = member?.organizationId;
  }
  if (!organizationId && teamId) {
    const team = await db.team.findUnique({
      where: { id: teamId },
      select: { organizationId: true }
    });
    organizationId = team?.organizationId;
  }

  if (event.action === "organization.create") {
    organizationId = stringValue(response.id) ?? organizationId;
    resourceId = stringValue(response.id) ?? resourceId;
  } else if (event.action === "organization.invitation.create") {
    organizationId = stringValue(response.organizationId) ?? organizationId;
    resourceId = stringValue(response.id) ?? resourceId;
  } else if (event.action === "organization.team.create") {
    organizationId = stringValue(response.organizationId) ?? organizationId;
    resourceId = stringValue(response.id) ?? resourceId;
  }

  return {
    organizationId: organizationId ?? activeOrganizationId ?? undefined,
    resourceId
  };
}

export const beforeAuthRequest = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/sign-up/email" && env.AUTH_REGISTRATION === "invitation") {
    const body = asRecord(ctx.body);
    const email = stringValue(body.email)?.toLowerCase();
    const invitationId = ctx.headers?.get("x-invitation-id");
    const invitation = await findValidInvitationForSignUp(invitationId, email);

    if (!email || !invitation || invitation.email.toLowerCase() !== email) {
      throw APIError.from("FORBIDDEN", {
        code: "VALID_INVITATION_REQUIRED",
        message: "Une invitation valide est requise pour créer un compte."
      });
    }
  }

  if (ctx.path !== "/admin/set-role" && ctx.path !== "/admin/update-user") {
    return;
  }

  const session = await getAuthoritativeSessionFromCtx(ctx);
  if (!session) return;

  const body = asRecord(ctx.body);
  if (stringValue(body.userId) !== session.user.id) return;

  const requestedRole =
    ctx.path === "/admin/set-role" ? body.role : asRecord(body.data).role;

  if (requestedRole !== undefined && !rolesContainAdmin(requestedRole)) {
    throw APIError.from("BAD_REQUEST", {
      code: "CANNOT_REMOVE_OWN_ADMIN_ROLE",
      message: "Vous ne pouvez pas retirer votre propre rôle administrateur."
    });
  }
});

export const afterAuthRequest = createAuthMiddleware(async (ctx) => {
  const event =
    getAdminAuditEvent(ctx.path, ctx.body) ??
    getAuthSecurityAuditEvent(ctx.path, ctx.body) ??
    getOrganizationAuditEvent(ctx.path, ctx.body) ??
    getBillingAuditEvent(ctx.path, ctx.body);
  if (!event || !requestSucceeded(ctx.context.returned)) return;

  const session = await getAuthoritativeSessionFromCtx(ctx);
  if (!session) return;

  try {
    const target = await resolveAuditTarget(
      event,
      ctx.body,
      ctx.context.returned,
      session.session.activeOrganizationId
    );
    await writeAuditLogReliable({
      actorId: session.user.id,
      organizationId: target.organizationId,
      action: event.action,
      resourceType: event.resourceType,
      resourceId:
        target.resourceId ??
        (event.resourceType === "subscription" ||
        event.action.startsWith("security.two-factor.")
          ? session.user.id
          : undefined),
      metadata: event.metadata,
      requestId: ctx.headers?.get("x-request-id") ?? randomUUID()
    });
  } catch (error) {
    logger.error(
      {
        action: event.action,
        actorId: session.user.id,
        errorType: error instanceof Error ? error.name : "UnknownError"
      },
      "Native Better Auth admin action succeeded but audit persistence failed"
    );
  }
});

export async function preventUnsafeUserDeletion(userId: string) {
  const [articleCount, soleOwnedOrganizations, activeSubscriptionCount] =
    await Promise.all([
      db.article.count({ where: { authorId: userId } }),
      findSoleOwnedOrganizations(userId),
      db.subscription.count({
        where: {
          referenceId: userId,
          status: { in: ["active", "trialing", "past_due", "unpaid", "paused"] }
        }
      })
    ]);

  if (activeSubscriptionCount > 0) {
    throw APIError.from("BAD_REQUEST", {
      code: "USER_HAS_ACTIVE_SUBSCRIPTION",
      message:
        "Résiliez l'abonnement actif et attendez sa clôture avant de supprimer le compte."
    });
  }

  if (soleOwnedOrganizations.length > 0) {
    throw APIError.from("BAD_REQUEST", {
      code: "USER_IS_SOLE_ORGANIZATION_OWNER",
      message:
        "Transférez la propriété ou supprimez les organisations dont vous êtes l'unique propriétaire avant de supprimer le compte."
    });
  }

  if (articleCount === 0) return;

  throw APIError.from("BAD_REQUEST", {
    code: "USER_OWNS_ARTICLES",
    message:
      "Le compte possède encore des articles. Supprimez-les ou transférez-les avant de supprimer le compte."
  });
}
