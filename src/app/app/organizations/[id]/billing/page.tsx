import type { Metadata } from "next";
import { notFound, unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { Header } from "@/components/navigation";
import { PageContainer, PageHeader } from "@/components/design-system";
import { env } from "@/env";
import { BillingSettings } from "@/modules/billing/components/billing-settings";
import { billingPlanCatalog } from "@/modules/billing/plans";
import {
  canAccessBillingReference,
  getBillingOverview
} from "@/modules/billing/server/billing.service";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "Facturation de l'organisation" };

export default async function OrganizationBillingPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) unauthorized();
  const { id } = await params;
  const [organization, canManage] = await Promise.all([
    db.organization.findUnique({
      where: { id },
      select: { id: true, name: true }
    }),
    canAccessBillingReference(session.user.id, id, "manage")
  ]);
  if (!organization || !canManage) notFound();
  const overview = await getBillingOverview(session.user.id, id);

  return (
    <>
      <Header title="Facturation" back />
      <PageContainer className="max-w-6xl">
        <PageHeader
          title={`Facturation — ${organization.name}`}
          description="Abonnement et droits calculés pour cette organisation."
        />
        <BillingSettings
          enabled={env.BILLING_PROVIDER === "stripe"}
          canManage={canManage}
          organizationId={id}
          plans={Object.values(billingPlanCatalog)}
          subscriptions={overview.subscriptions}
          entitlements={overview.entitlements}
        />
      </PageContainer>
    </>
  );
}
