import Link from "next/link";
import { api } from "@/trpc/server";

export default async function AdminPage() {
  const [users, organizations] = await Promise.all([
    api.user.list({ page: 1, pageSize: 1 }),
    api.organization.adminList({ page: 1, pageSize: 1 })
  ]);
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">Administration</h1>
        <p className="text-muted-foreground mt-2">
          Vue globale de la plateforme. Les rôles d&apos;organisation sont
          distincts.
        </p>
      </div>
      <Link
        href="/admin/users"
        className="block max-w-sm rounded-xl border p-6 hover:shadow-md"
      >
        <p className="text-muted-foreground text-sm">Utilisateurs</p>
        <p className="mt-2 text-3xl font-bold">{users.total}</p>
      </Link>
      <Link
        href="/admin/organizations"
        className="block max-w-sm rounded-xl border p-6 hover:shadow-md"
      >
        <p className="text-muted-foreground text-sm">Organisations</p>
        <p className="mt-2 text-3xl font-bold">{organizations.total}</p>
      </Link>
    </main>
  );
}
