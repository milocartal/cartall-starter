import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const runId = randomUUID();
const eventId = `evt_${runId}`;
const webhookSecret = "whsec_billingintegration";
let post: (typeof import("@/app/api/auth/[...all]/route"))["POST"];
let db: (typeof import("@/server/db"))["db"];

const payload = JSON.stringify({
  id: eventId,
  object: "event",
  api_version: "2026-11-18.clover",
  created: Math.floor(Date.now() / 1000),
  data: { object: { id: `cus_${runId}`, object: "customer" } },
  livemode: false,
  pending_webhooks: 1,
  request: null,
  type: "customer.created"
});

function webhookRequest(signature: string) {
  return post(
    new Request("http://localhost:3000/api/auth/stripe/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "stripe-signature": signature
      },
      body: payload
    })
  );
}

beforeAll(async () => {
  Object.assign(process.env, {
    BETTER_AUTH_SECRET:
      process.env.BETTER_AUTH_SECRET ??
      "billing-test-secret-at-least-thirty-two-characters",
    BETTER_AUTH_URL: "http://localhost:3000",
    APP_URL: "http://localhost:3000",
    NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    EMAIL_PROVIDER: "disabled",
    BILLING_PROVIDER: "stripe",
    STRIPE_SECRET_KEY: "sk_test_billingintegration",
    STRIPE_WEBHOOK_SECRET: webhookSecret,
    STRIPE_PRO_PRICE_ID: "price_prointegration",
    STRIPE_BUSINESS_PRICE_ID: "price_businessintegration"
  });
  ({ POST: post } = await import("@/app/api/auth/[...all]/route"));
  ({ db } = await import("@/server/db"));
});

afterAll(async () => {
  if (db) {
    await db.billingWebhookEvent.deleteMany({ where: { id: eventId } });
    await db.$disconnect();
  }
});

describe("Stripe webhook", () => {
  it("rejects an invalid signature", async () => {
    const response = await webhookRequest("invalid-signature");
    expect(response.status).toBe(400);
    await expect(
      db.billingWebhookEvent.findUnique({ where: { id: eventId } })
    ).resolves.toBeNull();
  });

  it("verifies the signature and records duplicate deliveries once", async () => {
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret: webhookSecret
    });
    const first = await webhookRequest(signature);
    const second = await webhookRequest(signature);
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    await expect(
      db.billingWebhookEvent.count({ where: { id: eventId } })
    ).resolves.toBe(1);
    await expect(
      db.auditLog.count({ where: { requestId: `stripe:${eventId}` } })
    ).resolves.toBe(1);
  });
});
