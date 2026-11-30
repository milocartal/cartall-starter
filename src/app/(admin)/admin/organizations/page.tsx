import { PageContainer, PageHeader } from "@/components/design-system";
import { Header } from "@/components/navigation";
import { parseTablePagination, parseTableSort } from "@/lib/table-query";
import { OrganizationsDataTable } from "@/modules/admin/components/organizations-data-table";
import { api } from "@/trpc/server";

export default async function AdminOrganizationsPage({
  searchParams
}: {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
    sort?: string;
    order?: string;
  }>;
}) {
  const params = await searchParams;
  const { page, pageSize } = parseTablePagination(params);
  const { sort, order } = parseTableSort(
    params,
    ["name", "slug", "createdAt"] as const,
    "createdAt"
  );
  const result = await api.organization.adminList({
    page,
    pageSize,
    search: params.search || undefined,
    sort,
    order
  });

  return (
    <>
      <Header title="Organisations" />
      <PageContainer>
        <PageHeader
          title="Organisations"
          description="Consultation globale ; la gestion reste déléguée aux propriétaires."
        />
        <OrganizationsDataTable
          data={result.items}
          page={result.page}
          pageSize={result.pageSize}
          total={result.total}
          search={params.search}
          sorting={[{ id: sort, desc: order === "desc" }]}
        />
      </PageContainer>
    </>
  );
}
