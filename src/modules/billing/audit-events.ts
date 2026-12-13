import type { AdminAuditEvent } from "@/modules/auth/audit-events";

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as UnknownRecord)
    : {};
}

function text(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function getBillingAuditEvent(
  path: string,
  rawBody: unknown
): AdminAuditEvent | null {
  const body = record(rawBody);
  const referenceId = text(body.referenceId);
  const organizationId =
    body.customerType === "organization" ? referenceId : undefined;
  const base = {
    resourceType: "subscription",
    resourceId: referenceId,
    organizationId
  };
  switch (path) {
    case "/subscription/upgrade":
      return {
        ...base,
        action: "billing.checkout.create",
        metadata: { plan: text(body.plan) ?? null }
      };
    case "/subscription/cancel":
      return { ...base, action: "billing.subscription.cancel" };
    case "/subscription/restore":
      return { ...base, action: "billing.subscription.restore" };
    case "/subscription/billing-portal":
      return { ...base, action: "billing.portal.create" };
    default:
      return null;
  }
}
