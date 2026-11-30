import { notFound } from "next/navigation";
import { DisplayArticle } from "@/modules/articles/components/display-article";
import { api } from "@/trpc/server";

export default async function PublicArticlePage({
  params
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await api.article.getBySlug({ slug });
  if (!article) notFound();

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <DisplayArticle article={article} />
    </main>
  );
}
