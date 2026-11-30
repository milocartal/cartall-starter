import Link from "next/link";
import { api } from "@/trpc/server";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from "@/components/ui/table";

export default async function AdminOrganizationsPage() {
  const organizations = await api.organization.adminList({
    page: 1,
    pageSize: 100
  });

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold">Organisations</h1>
        <p className="text-muted-foreground">
          Consultation globale uniquement ; la gestion reste déléguée aux
          propriétaires de chaque organisation.
        </p>
      </header>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nom</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Membres</TableHead>
              <TableHead>Équipes</TableHead>
              <TableHead>Création</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {organizations.items.map((organization) => (
              <TableRow key={organization.id}>
                <TableCell className="font-medium">
                  <Link
                    className="hover:underline"
                    href={`/admin/organizations/${organization.id}`}
                  >
                    {organization.name}
                  </Link>
                </TableCell>
                <TableCell>{organization.slug}</TableCell>
                <TableCell>{organization._count.members}</TableCell>
                <TableCell>{organization._count.teams}</TableCell>
                <TableCell>
                  {organization.createdAt.toLocaleDateString("fr-FR")}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </main>
  );
}
