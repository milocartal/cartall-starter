import "server-only";
import Stripe from "stripe";
import { getBillingEnv } from "@/env";

let stripeClient: Stripe | undefined;

export function getStripeClient() {
  const config = getBillingEnv();
  if (!config) throw new Error("Billing is disabled.");
  stripeClient ??= new Stripe(config.secretKey, {
    maxNetworkRetries: 2,
    timeout: 15_000
  });
  return { client: stripeClient, config };
}
