import type { Metadata } from "next";
import { unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { OrganizationsList } from "@/modules/organizations/components/organizations-list";
import { db } from "@/server/db";
import { PageContainer, PageHeader } from "@/components/design-system";
import { Header } from "@/components/navigation";

export const metadata: Metadata = { title: "Organisations" };

export default async function OrganizationsPage() {
  const session = await getSession();
  if (!session) unauthorized();

  const memberships = await db.member.findMany({
    where: { userId: session.user.id },
    include: {
      organization: {
        include: { _count: { select: { members: true, teams: true } } }
      }
    },
    orderBy: { createdAt: "asc" }
  });

  return (
    <>
      <Header title="Organisations" />
      <PageContainer className="max-w-6xl">
        <PageHeader
          title="Organisations"
          description="Créez vos espaces de travail et gérez leurs membres et équipes."
        />
        <OrganizationsList
          organizations={memberships.map(({ organization, role }) => ({
            id: organization.id,
            name: organization.name,
            slug: organization.slug,
            role,
            memberCount: organization._count.members,
            teamCount: organization._count.teams
          }))}
        />
      </PageContainer>
    </>
  );
}
