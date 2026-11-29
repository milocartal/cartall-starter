import Link from "next/link";
import { api } from "@/trpc/server";

export const metadata = {
  title: "Articles",
  description: "Les articles publiés."
};

export default async function ArticlesPage() {
  const result = await api.article.listPublic({ page: 1, pageSize: 24 });

  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-16">
      <header className="mb-10 space-y-2">
        <Link
          href="/"
          className="text-muted-foreground text-sm hover:underline"
        >
          ← Accueil
        </Link>
        <h1 className="text-4xl font-bold tracking-tight">Articles</h1>
        <p className="text-muted-foreground">Contenus publiés uniquement.</p>
      </header>
      {result.items.length ? (
        <div className="grid gap-6 md:grid-cols-2">
          {result.items.map((article) => (
            <Link
              key={article.id}
              href={`/articles/${article.slug}`}
              className="rounded-xl border p-6 transition-shadow hover:shadow-md"
            >
              <h2 className="text-xl font-semibold">{article.title}</h2>
              {article.bodyTxt ? (
                <p className="text-muted-foreground mt-3 line-clamp-3 text-sm">
                  {article.bodyTxt}
                </p>
              ) : null}
              <p className="text-muted-foreground mt-4 text-xs">
                {article.author.name}
              </p>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-muted-foreground rounded-xl border border-dashed p-10 text-center">
          Aucun article publié.
        </p>
      )}
    </main>
  );
}
