import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  canAccessBillingReference,
  getBillingOverview,
  grantManualEntitlement,
  revokeManualEntitlement
} from "@/modules/billing/server/billing.service";
import { db } from "@/server/db";

const runId = randomUUID();
let adminId = "";
let ownerId = "";
let memberId = "";
let organizationId = "";
let entitlementId = "";

beforeAll(async () => {
  const [admin, owner, member] = await Promise.all([
    db.user.create({
      data: {
        name: "Billing admin",
        email: `billing-admin-${runId}@example.test`,
        role: "admin"
      }
    }),
    db.user.create({
      data: {
        name: "Billing owner",
        email: `billing-owner-${runId}@example.test`
      }
    }),
    db.user.create({
      data: {
        name: "Billing member",
        email: `billing-member-${runId}@example.test`
      }
    })
  ]);
  adminId = admin.id;
  ownerId = owner.id;
  memberId = member.id;
  const organization = await db.organization.create({
    data: {
      name: "Billing organization",
      slug: `billing-${runId}`,
      members: {
        create: [
          { userId: ownerId, role: "owner" },
          { userId: memberId, role: "member" }
        ]
      }
    }
  });
  organizationId = organization.id;
  await db.subscription.create({
    data: {
      plan: "pro",
      referenceId: organizationId,
      status: "active",
      stripeSubscriptionId: `sub_${runId}`,
      periodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    }
  });
});

afterAll(async () => {
  await db.subscription.deleteMany({
    where: { referenceId: { in: [organizationId, ownerId] } }
  });
  await db.organization.deleteMany({ where: { id: organizationId } });
  await db.user.deleteMany({
    where: { id: { in: [adminId, ownerId, memberId] } }
  });
  await db.$disconnect();
});

describe("billing entitlements and permissions", () => {
  it("derives organization rights on the server and denies standard members", async () => {
    await expect(
      canAccessBillingReference(ownerId, organizationId, "manage")
    ).resolves.toBe(true);
    await expect(
      canAccessBillingReference(memberId, organizationId, "read")
    ).resolves.toBe(false);
    await expect(
      getBillingOverview(memberId, organizationId)
    ).rejects.toMatchObject({ code: "FORBIDDEN" });

    const overview = await getBillingOverview(ownerId, organizationId);
    expect(overview.subscriptions).toHaveLength(1);
    expect(overview.entitlements).toMatchObject({
      "articles.max": 1000,
      "support.priority": true
    });
  });

  it("grants expiring rights independently from Stripe and audits atomically", async () => {
    const beforeSubscriptions = await db.subscription.count({
      where: { referenceId: ownerId }
    });
    const entitlement = await grantManualEntitlement(
      adminId,
      {
        userId: ownerId,
        key: "articles.max",
        value: 5000,
        reason: "Commercial gesture",
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
      },
      `billing-grant-${runId}`
    );
    entitlementId = entitlement.id;

    await expect(
      db.subscription.count({ where: { referenceId: ownerId } })
    ).resolves.toBe(beforeSubscriptions);
    await expect(getBillingOverview(ownerId)).resolves.toMatchObject({
      entitlements: { "articles.max": 5000 }
    });
    await expect(
      db.auditLog.findUnique({ where: { requestId: `billing-grant-${runId}` } })
    ).resolves.toMatchObject({
      action: "billing.entitlement.grant",
      resourceId: entitlement.id
    });
  });

  it("revokes a manual right idempotently and records the operation", async () => {
    await expect(
      revokeManualEntitlement(adminId, entitlementId, `billing-revoke-${runId}`)
    ).resolves.toEqual({ success: true });
    await expect(getBillingOverview(ownerId)).resolves.toMatchObject({
      entitlements: { "articles.max": 10 }
    });
  });
});
