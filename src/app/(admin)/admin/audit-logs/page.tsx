import { api } from "@/trpc/server";

export default async function AuditLogsPage({
  searchParams
}: {
  searchParams: Promise<{ action?: string; resourceType?: string }>;
}) {
  const params = await searchParams;
  const result = await api.audit.list({
    page: 1,
    pageSize: 100,
    action: params.action || undefined,
    resourceType: params.resourceType || undefined
  });
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div>
        <h1 className="text-3xl font-bold">Journal d&apos;activité</h1>
        <p className="text-muted-foreground mt-2">
          Actions sensibles enregistrées sans secrets ni contenu personnel.
        </p>
      </div>
      <form className="flex flex-wrap gap-2">
        <input
          name="action"
          defaultValue={params.action}
          maxLength={100}
          placeholder="Action"
          className="bg-background h-10 rounded-md border px-3 text-sm"
        />
        <input
          name="resourceType"
          defaultValue={params.resourceType}
          maxLength={100}
          placeholder="Type de ressource"
          className="bg-background h-10 rounded-md border px-3 text-sm"
        />
        <button className="bg-primary text-primary-foreground rounded-md px-4 text-sm">
          Filtrer
        </button>
      </form>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="p-3">Date</th>
              <th className="p-3">Acteur</th>
              <th className="p-3">Action</th>
              <th className="p-3">Ressource</th>
              <th className="p-3">Identifiant</th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((event) => (
              <tr key={event.id} className="border-t">
                <td className="p-3">
                  {event.createdAt.toLocaleString("fr-FR")}
                </td>
                <td className="p-3">{event.actor?.name ?? "Système"}</td>
                <td className="p-3 font-mono text-xs">{event.action}</td>
                <td className="p-3">{event.resourceType}</td>
                <td className="p-3 font-mono text-xs">
                  {event.resourceId ?? "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
