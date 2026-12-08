import type { Metadata } from "next";
import { unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { Header } from "@/components/navigation";
import { PageContainer, PageHeader } from "@/components/design-system";
import { env } from "@/env";
import { BillingSettings } from "@/modules/billing/components/billing-settings";
import { billingPlanCatalog } from "@/modules/billing/plans";
import { getBillingOverview } from "@/modules/billing/server/billing.service";

export const metadata: Metadata = { title: "Abonnement" };

export default async function BillingPage() {
  const session = await getSession();
  if (!session) unauthorized();
  const overview = await getBillingOverview(session.user.id);

  return (
    <>
      <Header title="Abonnement" />
      <PageContainer className="max-w-6xl">
        <PageHeader
          title="Abonnement"
          description="Gérez votre plan, votre portail Stripe et vos droits effectifs."
        />
        <BillingSettings
          enabled={env.BILLING_PROVIDER === "stripe"}
          canManage
          plans={Object.values(billingPlanCatalog)}
          subscriptions={overview.subscriptions}
          entitlements={overview.entitlements}
        />
      </PageContainer>
    </>
  );
}
