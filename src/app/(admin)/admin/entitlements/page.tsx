import type { Metadata } from "next";
import { Header } from "@/components/navigation";
import { PageContainer, PageHeader } from "@/components/design-system";
import { EntitlementAdmin } from "@/modules/billing/components/entitlement-admin";

export const metadata: Metadata = { title: "Droits manuels" };

export default function EntitlementsAdminPage() {
  return (
    <>
      <Header title="Droits manuels" />
      <PageContainer className="max-w-6xl">
        <PageHeader
          title="Droits manuels"
          description="Attribuez un droit temporaire sans créer de faux abonnement Stripe."
        />
        <EntitlementAdmin />
      </PageContainer>
    </>
  );
}
