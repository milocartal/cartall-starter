import type { Metadata } from "next";
import { notFound, unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { env } from "@/env";
import { OrganizationWorkspace } from "@/modules/organizations/components/organization-workspace";
import { api } from "@/trpc/server";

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
    <main className="mx-auto w-full max-w-6xl space-y-8 p-6 md:p-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">
          {workspace.organization.name}
        </h1>
        <p className="text-muted-foreground">
          Paramètres, membres et équipes de l&apos;organisation.
        </p>
      </header>
      <OrganizationWorkspace
        organization={{
          ...workspace.organization,
          invitations: workspace.organization.invitations.map((invitation) => ({
            ...invitation,
            expiresAt: invitation.expiresAt.toISOString()
          }))
        }}
        currentUserId={session.user.id}
        currentRole={workspace.currentMember.role}
        emailEnabled={env.EMAIL_PROVIDER === "resend"}
      />
    </main>
  );
}
