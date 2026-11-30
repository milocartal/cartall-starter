import type { Metadata } from "next";
import { unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { OrganizationsList } from "@/modules/organizations/components/organizations-list";
import { db } from "@/server/db";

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
    <main className="mx-auto w-full max-w-6xl space-y-8 p-6 md:p-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Organisations</h1>
        <p className="text-muted-foreground">
          Créez vos espaces de travail et gérez leurs membres et équipes.
        </p>
      </header>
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
    </main>
  );
}
