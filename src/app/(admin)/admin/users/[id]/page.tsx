import { notFound } from "next/navigation";
import { AdminUserActions } from "@/modules/admin/components/user-actions";
import { api } from "@/trpc/server";

export default async function AdminUserPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await api.user.getById({ id });
  if (!user) notFound();

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">{user.name}</h1>
        <p className="text-muted-foreground mt-2">{user.email}</p>
      </div>
      <dl className="grid gap-4 rounded-xl border p-6 sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground text-sm">Rôle plateforme</dt>
          <dd className="font-medium">{user.role ?? "user"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">Email vérifié</dt>
          <dd className="font-medium">{user.emailVerified ? "Oui" : "Non"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">État</dt>
          <dd className="font-medium">{user.banned ? "Banni" : "Actif"}</dd>
        </div>
        <div>
          <dt className="text-muted-foreground text-sm">Création</dt>
          <dd className="font-medium">
            {user.createdAt.toLocaleString("fr-FR")}
          </dd>
        </div>
      </dl>
      <AdminUserActions
        userId={user.id}
        banned={Boolean(user.banned)}
        role={user.role ?? "user"}
      />
    </main>
  );
}
