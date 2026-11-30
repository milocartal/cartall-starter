import { PageContainer, PageHeader } from "@/components/design-system";
import { Header } from "@/components/navigation";
import { parseTablePagination, parseTableSort } from "@/lib/table-query";
import { UsersDataTable } from "@/modules/admin/components/users-data-table";
import { api } from "@/trpc/server";

export default async function AdminUsersPage({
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
    ["name", "email", "role", "createdAt"] as const,
    "createdAt"
  );
  const result = await api.user.list({
    page,
    pageSize,
    search: params.search || undefined,
    sort,
    order
  });

  return (
    <>
      <Header title="Utilisateurs" />
      <PageContainer>
        <PageHeader
          title="Utilisateurs"
          description={`${result.total} compte(s) sur la plateforme.`}
        />
        <UsersDataTable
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
