import { HydrateClient } from "@/trpc/server";
import { CreateArticle } from "@/modules/articles/components/create-article";
import { Header } from "@/components/navigation";
import { env } from "@/env";

export default async function NewArticlePage() {
  return (
    <HydrateClient>
      <Header title="Nouvel article" back />
      <main className="container mx-auto space-y-6 p-6 pt-28">
        <section className="bg-background flex h-full w-full flex-col rounded-lg px-6 py-4 shadow">
          <div className="mb-4 space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">
              Nouvel article
            </h1>
            <p className="text-muted-foreground">Créez un nouvel article</p>
          </div>
          <CreateArticle storageEnabled={env.STORAGE_PROVIDER === "s3"} />
        </section>
      </main>
    </HydrateClient>
  );
}
