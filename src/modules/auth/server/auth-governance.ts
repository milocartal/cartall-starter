import "server-only";

import {
  APIError,
  createAuthMiddleware,
  getAuthoritativeSessionFromCtx,
  isAPIError
} from "better-auth/api";
import { writeAuditLog } from "@/modules/audit/server/audit.service";
import {
  getAdminAuditEvent,
  getOrganizationAuditEvent
} from "@/modules/auth/audit-events";
import { env } from "@/env";
import { db } from "@/server/db";
import { logger } from "@/server/logger";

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

export const beforeAuthRequest = createAuthMiddleware(async (ctx) => {
  if (ctx.path === "/sign-up/email" && env.AUTH_REGISTRATION === "invitation") {
    const body = asRecord(ctx.body);
    const email = stringValue(body.email)?.toLowerCase();
    const invitationId = ctx.headers?.get("x-invitation-id");
    const invitation = invitationId
      ? await db.invitation.findUnique({ where: { id: invitationId } })
      : null;

    if (
      !email ||
      !invitation ||
      invitation.email.toLowerCase() !== email ||
      invitation.status !== "pending" ||
      invitation.expiresAt <= new Date()
    ) {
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
    getOrganizationAuditEvent(ctx.path, ctx.body);
  if (!event || !requestSucceeded(ctx.context.returned)) return;

  const session = await getAuthoritativeSessionFromCtx(ctx);
  if (!session) return;

  try {
    await writeAuditLog({
      actorId: session.user.id,
      organizationId:
        stringValue(asRecord(ctx.body).organizationId) ??
        session.session.activeOrganizationId ??
        undefined,
      action: event.action,
      resourceType: event.resourceType,
      resourceId: event.resourceId,
      metadata: event.metadata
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

export async function preventUserDeletionWithArticles(userId: string) {
  const articleCount = await db.article.count({ where: { authorId: userId } });
  if (articleCount === 0) return;

  throw APIError.from("BAD_REQUEST", {
    code: "USER_OWNS_ARTICLES",
    message:
      "Le compte possède encore des articles. Supprimez-les ou transférez-les avant de supprimer le compte."
  });
}
