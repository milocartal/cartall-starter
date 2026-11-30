import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/trpc/server";

export default async function AdminOrganizationPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const organization = await api.organization.adminDetail({
    organizationId: id
  });
  if (!organization) notFound();

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <header>
        <h1 className="text-3xl font-bold">{organization.name}</h1>
        <p className="text-muted-foreground mt-2">/{organization.slug}</p>
      </header>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Membres ({organization.members.length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            {organization.members.map((member) => (
              <div className="flex items-center gap-3 py-3" key={member.id}>
                <div className="flex-1">
                  <p className="font-medium">{member.user.name}</p>
                  <p className="text-muted-foreground text-sm">
                    {member.user.email}
                  </p>
                </div>
                <Badge variant="outline">{member.role}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Équipes ({organization.teams.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {organization.teams.map((team) => (
              <div className="rounded-md border p-3" key={team.id}>
                {team.name}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
