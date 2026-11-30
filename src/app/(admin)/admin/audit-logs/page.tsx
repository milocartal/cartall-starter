import { PageContainer, PageHeader } from "@/components/design-system";
import { Header } from "@/components/navigation";
import { parseTablePagination, parseTableSort } from "@/lib/table-query";
import { AuditDataTable } from "@/modules/admin/components/audit-data-table";
import { api } from "@/trpc/server";

export default async function AuditLogsPage({
  searchParams
}: {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
    resourceType?: string;
    sort?: string;
    order?: string;
  }>;
}) {
  const params = await searchParams;
  const { page, pageSize } = parseTablePagination(params);
  const { sort, order } = parseTableSort(
    params,
    ["createdAt", "action", "resourceType"] as const,
    "createdAt"
  );
  const result = await api.audit.list({
    page,
    pageSize,
    search: params.search || undefined,
    resourceType: params.resourceType || undefined,
    sort,
    order
  });

  return (
    <>
      <Header title="Journal d’activité" />
      <PageContainer>
        <PageHeader
          title="Journal d’activité"
          description="Actions sensibles enregistrées sans secrets ni contenu personnel."
        />
        <AuditDataTable
          data={result.items}
          page={result.page}
          pageSize={result.pageSize}
          total={result.total}
          search={params.search}
          resourceType={params.resourceType}
          sorting={[{ id: sort, desc: order === "desc" }]}
        />
      </PageContainer>
    </>
  );
}
