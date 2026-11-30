import { HydrateClient, api } from "@/trpc/server";
import { DisplayArticle } from "@/modules/articles/components/display-article";
import { notFound } from "next/navigation";
import { Header } from "@/components/navigation";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await api.article.getMineBySlug({ slug });

  if (!article) {
    notFound();
  }

  return (
    <HydrateClient>
      <Header title={article.title} back />
      <main className="container mx-auto space-y-6 p-6 pt-28">
        <section className="bg-background flex h-full w-full flex-col rounded-lg px-6 py-4 shadow">
          <DisplayArticle article={article} />
        </section>
      </main>
    </HydrateClient>
  );
}
