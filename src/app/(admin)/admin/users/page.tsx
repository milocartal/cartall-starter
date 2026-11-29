import Link from "next/link";
import { api } from "@/trpc/server";

export default async function AdminUsersPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string; search?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);
  const result = await api.user.list({
    page,
    pageSize: 20,
    search: params.search || undefined
  });
  const pageCount = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">Utilisateurs</h1>
        <p className="text-muted-foreground mt-2">{result.total} compte(s)</p>
      </div>
      <form className="flex max-w-lg gap-2">
        <input
          type="search"
          name="search"
          defaultValue={params.search}
          maxLength={100}
          placeholder="Nom ou email"
          className="bg-background h-10 flex-1 rounded-md border px-3 text-sm"
        />
        <button className="bg-primary text-primary-foreground rounded-md px-4 text-sm">
          Rechercher
        </button>
      </form>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3">Nom</th>
              <th className="p-3">Email</th>
              <th className="p-3">Rôle</th>
              <th className="p-3">État</th>
              <th className="p-3">Création</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((user) => (
              <tr key={user.id} className="border-t">
                <td className="p-3 font-medium">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="hover:underline"
                  >
                    {user.name}
                  </Link>
                </td>
                <td className="p-3">{user.email}</td>
                <td className="p-3">{user.role ?? "user"}</td>
                <td className="p-3">{user.banned ? "Banni" : "Actif"}</td>
                <td className="p-3">
                  {user.createdAt.toLocaleDateString("fr-FR")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="flex items-center justify-between text-sm">
        {page > 1 ? (
          <Link href={{ query: { search: params.search, page: page - 1 } }}>
            ← Précédent
          </Link>
        ) : (
          <span />
        )}
        <span>
          Page {page} sur {pageCount}
        </span>
        {page < pageCount ? (
          <Link href={{ query: { search: params.search, page: page + 1 } }}>
            Suivant →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </main>
  );
}
