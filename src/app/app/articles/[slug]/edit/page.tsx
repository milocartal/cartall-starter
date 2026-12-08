import { HydrateClient, api } from "@/trpc/server";
import { UpdateArticle } from "@/modules/articles/components/update-article";
import { notFound } from "next/navigation";
import { Header } from "@/components/navigation";
import { env } from "@/env";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function EditArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await api.article.getMineBySlug({ slug });

  if (!article) {
    notFound();
  }

  return (
    <HydrateClient>
      <Header title={`Modifier ${article.title}`} back />
      <main className="container mx-auto space-y-6 p-6 pt-28">
        <section className="bg-background flex h-full w-full flex-col rounded-lg px-6 py-4 shadow">
          <div className="mb-4 space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">
              Modifier l&apos;article
            </h1>
            <p className="text-muted-foreground">
              Modifiez les informations de l&apos;article
            </p>
          </div>

          <UpdateArticle
            article={article}
            storageEnabled={env.STORAGE_PROVIDER === "s3"}
          />
        </section>
      </main>
    </HydrateClient>
  );
}
