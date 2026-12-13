import "server-only";
import type Stripe from "stripe";
import { getBillingEnv } from "@/env";
import {
  claimStripeWebhookEvent,
  releaseStripeWebhookClaim
} from "@/modules/billing/server/billing.service";
import { getStripeClient } from "./billing-client";

export async function claimVerifiedStripeWebhook(request: Request): Promise<{
  event: Stripe.Event;
  state: "claimed" | "duplicate" | "processing";
} | null> {
  const config = getBillingEnv();
  const signature = request.headers.get("stripe-signature");
  if (!config || !signature) return null;
  try {
    const payload = await request.clone().text();
    const { client } = getStripeClient();
    const event = await client.webhooks.constructEventAsync(
      payload,
      signature,
      config.webhookSecret
    );
    return { event, state: await claimStripeWebhookEvent(event) };
  } catch {
    // Let the official Better Auth endpoint produce its normalized signature error.
    return null;
  }
}

export { releaseStripeWebhookClaim };
