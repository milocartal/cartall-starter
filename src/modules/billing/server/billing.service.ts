import "server-only";
import type Stripe from "stripe";
import { TRPCError } from "@trpc/server";
import type { Prisma } from "@/generated/prisma";
import { billingPlanCatalog, isBillingPlanName } from "@/modules/billing/plans";
import {
  writeAuditLog,
  writeAuditLogReliable
} from "@/modules/audit/server/audit.service";
import { hasOrganizationPermission } from "@/modules/organizations/permissions";
import { db } from "@/server/db";
import { logger } from "@/server/logger";

const activeSubscriptionStatuses = ["active", "trialing"];

async function organizationBillingRole(userId: string, organizationId: string) {
  return db.member.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { role: true }
  });
}

export async function canAccessBillingReference(
  userId: string,
  referenceId: string,
  action: "read" | "manage"
) {
  if (referenceId === userId) return true;
  const member = await organizationBillingRole(userId, referenceId);
  return Boolean(
    member &&
    hasOrganizationPermission(member.role, {
      billing: [action]
    })
  );
}

async function assertBillingSubject(userId: string, organizationId?: string) {
  if (!organizationId) return userId;
  if (!(await canAccessBillingReference(userId, organizationId, "read"))) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return organizationId;
}

function mergeEntitlements(
  target: Record<string, boolean | number | string>,
  source: Record<string, boolean | number | string>
) {
  for (const [key, value] of Object.entries(source)) {
    const current = target[key];
    target[key] =
      typeof current === "number" && typeof value === "number"
        ? Math.max(current, value)
        : typeof current === "boolean" && typeof value === "boolean"
          ? current || value
          : value;
  }
}

export async function getBillingOverview(
  userId: string,
  organizationId?: string,
  now = new Date()
) {
  const referenceId = await assertBillingSubject(userId, organizationId);
  const [subscriptions, grants] = await Promise.all([
    db.subscription.findMany({
      where: {
        referenceId,
        status: { in: activeSubscriptionStatuses }
      },
      select: {
        id: true,
        plan: true,
        stripeSubscriptionId: true,
        status: true,
        periodEnd: true,
        trialEnd: true,
        cancelAtPeriodEnd: true,
        seats: true,
        billingInterval: true
      },
      orderBy: { periodEnd: "desc" }
    }),
    db.manualEntitlement.findMany({
      where: {
        ...(organizationId ? { organizationId } : { userId }),
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
      },
      select: { id: true, key: true, value: true, expiresAt: true },
      orderBy: { createdAt: "asc" }
    })
  ]);

  const entitlements: Record<string, boolean | number | string> = {
    ...billingPlanCatalog.free.entitlements
  };
  for (const subscription of subscriptions) {
    if (isBillingPlanName(subscription.plan)) {
      mergeEntitlements(
        entitlements,
        billingPlanCatalog[subscription.plan].entitlements
      );
    }
  }
  for (const grant of grants) {
    if (
      typeof grant.value === "boolean" ||
      typeof grant.value === "number" ||
      typeof grant.value === "string"
    ) {
      entitlements[grant.key] = grant.value;
    }
  }

  return {
    referenceId,
    customerType: organizationId
      ? ("organization" as const)
      : ("user" as const),
    subscriptions,
    manualEntitlements: grants,
    entitlements
  };
}

export async function grantManualEntitlement(
  actorId: string,
  input: {
    userId?: string;
    organizationId?: string;
    key: string;
    value: boolean | number | string;
    reason?: string;
    expiresAt: Date;
  },
  requestId: string
) {
  return db.$transaction(async (transaction) => {
    if (input.userId) {
      await transaction.user.findUniqueOrThrow({ where: { id: input.userId } });
    } else {
      await transaction.organization.findUniqueOrThrow({
        where: { id: input.organizationId! }
      });
    }
    const entitlement = await transaction.manualEntitlement.create({
      data: {
        userId: input.userId,
        organizationId: input.organizationId,
        key: input.key,
        value: input.value,
        reason: input.reason,
        expiresAt: input.expiresAt,
        grantedById: actorId
      }
    });
    await writeAuditLog(
      {
        actorId,
        organizationId: input.organizationId,
        action: "billing.entitlement.grant",
        resourceType: "manual-entitlement",
        resourceId: entitlement.id,
        metadata: {
          key: input.key,
          expiresAt: input.expiresAt.toISOString()
        },
        requestId
      },
      transaction
    );
    return entitlement;
  });
}

export async function revokeManualEntitlement(
  actorId: string,
  entitlementId: string,
  requestId: string
) {
  return db.$transaction(async (transaction) => {
    const entitlement = await transaction.manualEntitlement.findUnique({
      where: { id: entitlementId }
    });
    if (!entitlement) throw new TRPCError({ code: "NOT_FOUND" });
    if (!entitlement.revokedAt) {
      await transaction.manualEntitlement.update({
        where: { id: entitlement.id },
        data: { revokedAt: new Date() }
      });
    }
    await writeAuditLog(
      {
        actorId,
        organizationId: entitlement.organizationId ?? undefined,
        action: "billing.entitlement.revoke",
        resourceType: "manual-entitlement",
        resourceId: entitlement.id,
        metadata: { key: entitlement.key },
        requestId
      },
      transaction
    );
    return { success: true };
  });
}

export async function listManualEntitlements(input: {
  page: number;
  pageSize: number;
  activeOnly: boolean;
}) {
  const now = new Date();
  const where: Prisma.ManualEntitlementWhereInput = input.activeOnly
    ? {
        revokedAt: null,
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }]
      }
    : {};
  const [items, total] = await db.$transaction([
    db.manualEntitlement.findMany({
      where,
      select: {
        id: true,
        key: true,
        value: true,
        reason: true,
        expiresAt: true,
        revokedAt: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        organization: { select: { id: true, name: true } },
        grantedBy: { select: { id: true, name: true } }
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize
    }),
    db.manualEntitlement.count({ where })
  ]);
  return { items, total, page: input.page, pageSize: input.pageSize };
}

export async function recordStripeWebhookEvent(event: Stripe.Event) {
  const completedClaim = await db.billingWebhookEvent.updateMany({
    where: { id: event.id, status: "CLAIMED" },
    data: { status: "PROCESSED", processedAt: new Date() }
  });
  const inserted = await db.billingWebhookEvent.createMany({
    data: [
      {
        id: event.id,
        type: event.type,
        status: "PROCESSED",
        processedAt: new Date()
      }
    ],
    skipDuplicates: true
  });
  if (completedClaim.count === 0 && inserted.count === 0) {
    return { duplicate: true };
  }
  try {
    await writeAuditLogReliable({
      action: "billing.webhook.process",
      resourceType: "stripe-event",
      resourceId: event.id,
      metadata: { type: event.type },
      requestId: `stripe:${event.id}`
    });
  } catch (error) {
    logger.error(
      {
        eventId: event.id,
        eventType: event.type,
        errorType: error instanceof Error ? error.name : "UnknownError"
      },
      "Stripe event succeeded but audit persistence failed"
    );
  }
  return { duplicate: false };
}

export async function claimStripeWebhookEvent(event: Stripe.Event) {
  const inserted = await db.billingWebhookEvent.createMany({
    data: [
      {
        id: event.id,
        type: event.type,
        status: "CLAIMED",
        processedAt: null
      }
    ],
    skipDuplicates: true
  });
  if (inserted.count === 1) return "claimed" as const;
  const existing = await db.billingWebhookEvent.findUnique({
    where: { id: event.id },
    select: { status: true }
  });
  return existing?.status === "PROCESSED"
    ? ("duplicate" as const)
    : ("processing" as const);
}

export function releaseStripeWebhookClaim(eventId: string) {
  return db.billingWebhookEvent.deleteMany({
    where: { id: eventId, status: "CLAIMED" }
  });
}
