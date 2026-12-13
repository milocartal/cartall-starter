export type EntitlementValue = boolean | number | string;

export const billingPlanCatalog = {
  free: {
    name: "free",
    label: "Gratuit",
    description: "Le socle pour découvrir l'application.",
    entitlements: {
      "articles.max": 10,
      "storage.bytes": 100 * 1024 * 1024,
      "teams.max": 1,
      "support.priority": false
    }
  },
  pro: {
    name: "pro",
    label: "Pro",
    description: "Pour un usage individuel soutenu.",
    entitlements: {
      "articles.max": 1000,
      "storage.bytes": 10 * 1024 * 1024 * 1024,
      "teams.max": 10,
      "support.priority": true
    }
  },
  business: {
    name: "business",
    label: "Business",
    description: "Pour les organisations et leurs équipes.",
    entitlements: {
      "articles.max": 10000,
      "storage.bytes": 100 * 1024 * 1024 * 1024,
      "teams.max": 100,
      "support.priority": true
    }
  }
} as const;

export type BillingPlanName = keyof typeof billingPlanCatalog;

export function isBillingPlanName(value: string): value is BillingPlanName {
  return value in billingPlanCatalog;
}
