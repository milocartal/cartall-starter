import type { Metadata } from "next";
import { notFound, unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { env } from "@/env";
import { OrganizationWorkspace } from "@/modules/organizations/components/organization-workspace";
import { api } from "@/trpc/server";
import { PageContainer, PageHeader } from "@/components/design-system";
import { Header } from "@/components/navigation";

export const metadata: Metadata = { title: "Paramètres de l'organisation" };

export default async function OrganizationSettingsPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) unauthorized();
  const { id } = await params;
  const workspace = await api.organization
    .workspace({ organizationId: id })
    .catch(() => null);
  if (!workspace) notFound();

  return (
    <>
      <Header title={workspace.organization.name} back />
      <PageContainer className="max-w-6xl">
        <PageHeader
          title={workspace.organization.name}
          description="Paramètres, membres et équipes de l’organisation."
        />
        <OrganizationWorkspace
          organization={{
            ...workspace.organization,
            invitations: workspace.organization.invitations.map(
              (invitation) => ({
                ...invitation,
                expiresAt: invitation.expiresAt.toISOString()
              })
            )
          }}
          currentUserId={session.user.id}
          currentRole={workspace.currentMember.role}
          emailEnabled={env.EMAIL_PROVIDER === "resend"}
          storageEnabled={env.STORAGE_PROVIDER === "s3"}
          billingEnabled={env.BILLING_PROVIDER === "stripe"}
        />
      </PageContainer>
    </>
  );
}
