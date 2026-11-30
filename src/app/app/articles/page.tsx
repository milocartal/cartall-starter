import { HydrateClient, api } from "@/trpc/server";
import { DataTableArticle } from "@/modules/articles/components/article-data-table";
import { Header } from "@/components/navigation";
import { Link } from "@/components/ui/link";

export default async function ArticlesPage() {
  const articles = await api.article.listMine();

  return (
    <HydrateClient>
      <Header title="Articles" />
      <main className="container mx-auto space-y-6 p-6 pt-28">
        <section className="bg-background flex h-full w-full flex-col rounded-lg px-6 py-4 shadow">
          <DataTableArticle data={articles}>
            <Link href="/app/articles/new">Créer un nouvel article</Link>
          </DataTableArticle>
        </section>
      </main>
    </HydrateClient>
  );
}
