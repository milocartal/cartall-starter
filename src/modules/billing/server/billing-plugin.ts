import "server-only";
import { stripe } from "@better-auth/stripe";
import { getBillingEnv } from "@/env";
import { billingPlanCatalog } from "@/modules/billing/plans";
import {
  canAccessBillingReference,
  recordStripeWebhookEvent
} from "@/modules/billing/server/billing.service";
import { getStripeClient } from "./billing-client";

export function createBillingAuthPlugin() {
  const config = getBillingEnv();
  if (!config) return null;
  const { client } = getStripeClient();
  return stripe({
    stripeClient: client,
    stripeWebhookSecret: config.webhookSecret,
    createCustomerOnSignUp: false,
    organization: { enabled: true },
    subscription: {
      enabled: true,
      requireEmailVerification: true,
      plans: [
        {
          name: billingPlanCatalog.pro.name,
          priceId: config.proPriceId,
          limits: billingPlanCatalog.pro.entitlements,
          ...(config.trialDays > 0
            ? { freeTrial: { days: config.trialDays } }
            : {})
        },
        {
          name: billingPlanCatalog.business.name,
          priceId: config.businessPriceId,
          limits: billingPlanCatalog.business.entitlements,
          ...(config.trialDays > 0
            ? { freeTrial: { days: config.trialDays } }
            : {})
        }
      ],
      authorizeReference: async ({ user, referenceId, action }) =>
        canAccessBillingReference(
          user.id,
          referenceId,
          action === "list-subscription" ? "read" : "manage"
        )
    },
    onEvent: async (event) => {
      await recordStripeWebhookEvent(event);
    }
  });
}
