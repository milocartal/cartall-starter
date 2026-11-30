import { HydrateClient, api } from "@/trpc/server";
import { DataTableArticle } from "@/modules/articles/components/article-data-table";
import { Header } from "@/components/navigation";
import { Link } from "@/components/ui/link";
import { PageContainer, PageHeader } from "@/components/design-system";
import { parseTablePagination, parseTableSort } from "@/lib/table-query";

export default async function ArticlesPage({
  searchParams
}: {
  searchParams: Promise<{
    page?: string;
    pageSize?: string;
    search?: string;
    sort?: string;
    order?: string;
    status?: string;
  }>;
}) {
  const params = await searchParams;
  const { page, pageSize } = parseTablePagination(params);
  const { sort, order } = parseTableSort(
    params,
    ["title", "status", "publishedAt", "createdAt"] as const,
    "createdAt"
  );
  const status = ["DRAFT", "PUBLISHED", "HIDDEN", "ARCHIVED"].includes(
    params.status ?? ""
  )
    ? (params.status as "DRAFT" | "PUBLISHED" | "HIDDEN" | "ARCHIVED")
    : undefined;
  const articles = await api.article.listMine({
    page,
    pageSize,
    search: params.search || undefined,
    sort,
    order,
    status
  });

  return (
    <HydrateClient>
      <Header title="Articles" />
      <PageContainer>
        <PageHeader
          title="Articles"
          description="Créez, publiez et organisez vos contenus."
        />
        <section className="bg-background flex h-full w-full flex-col rounded-lg px-6 py-4 shadow">
          <DataTableArticle
            data={articles.items}
            page={articles.page}
            pageSize={articles.pageSize}
            total={articles.total}
            search={params.search}
            status={status}
            sorting={[{ id: sort, desc: order === "desc" }]}
          >
            <Link href="/app/articles/new">Créer un nouvel article</Link>
          </DataTableArticle>
        </section>
      </PageContainer>
    </HydrateClient>
  );
}
