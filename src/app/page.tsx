import Link from "next/link";
import { getSession } from "@/auth";
import { Footer } from "@/components/navigation";
import { Link as ShadLink } from "@/components/ui/link";
import { api } from "@/trpc/server";
import { Badge } from "@/components/ui/badge";
import { Calendar, User } from "lucide-react";
import { makeExcerpt } from "@/lib/utils";
import type { ArticleWithAuthor } from "@/modules/articles/types";
import { appConfig } from "@/config/app";
import { ThemeToggle } from "@/components/theme-toggle";

/**
 * Page d'accueil du site.
 * Affiche les fonctionnalités du starter et les articles récents publiés.
 *
 * @returns {Promise<JSX.Element>} La page d'accueil
 */
export default async function Home() {
  const session = await getSession();

  // Récupérer les articles publiés
  const allArticles = await api.article.getAll();
  const publishedArticles = allArticles
    .filter((article) => article.status === "PUBLISHED")
    .sort((a, b) => {
      if (!a.publishedAt || !b.publishedAt) return 0;
      return (
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    })
    .slice(0, 3); // Afficher les 3 derniers articles

  return (
    <div className="flex min-h-screen w-full flex-col bg-linear-to-b from-zinc-50 to-white dark:from-zinc-950 dark:to-black">
      {/* Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-6 py-4 sm:flex-row">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            {appConfig.name}
          </h2>
          <nav className="flex flex-wrap justify-center gap-2 sm:gap-4">
            <ThemeToggle persist={Boolean(session)} />
            {session ? (
              <>
                <ShadLink href="/app" variant={"outline"}>
                  Dashboard
                </ShadLink>
                <ShadLink href="/logout" variant={"default"}>
                  Se déconnecter
                </ShadLink>
              </>
            ) : (
              <>
                <ShadLink href="/login" variant={"outline"}>
                  Login
                </ShadLink>
                <ShadLink href="/register" variant={"default"}>
                  Get Started
                </ShadLink>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-6">
            <Badge variant="outline" className="text-xs font-medium">
              🚀 Next.js 16 • React 19 • TypeScript 5
            </Badge>
          </div>
          <h1 className="text-5xl font-bold tracking-tight text-zinc-900 sm:text-6xl dark:text-zinc-50">
            Démarrez vos projets avec{" "}
            <span className="bg-linear-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-cyan-400">
              {appConfig.name}
            </span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Starter <strong>Next.js monolithique</strong> avec une architecture
            inspirée de T3.
            <br />
            Auth complète, tRPC type-safe, Prisma, éditeur Lexical et bien plus.
            <br />
            <span className="mt-2 block text-sm text-zinc-500 dark:text-zinc-500">
              Simple, moderne et prêt à être validé pour votre production.
            </span>
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <ShadLink
              href="/register"
              variant={"default"}
              className="text-base"
            >
              Commencer gratuitement
            </ShadLink>
            <ShadLink
              href="/articles"
              variant={"outline"}
              className="text-base"
            >
              Voir les articles
            </ShadLink>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mx-auto mt-32 max-w-7xl">
          <div className="mb-12 text-center">
            <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
              Tout ce dont vous avez besoin, prêt à l&apos;emploi
            </h2>
            <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
              Un starter complet pour démarrer vos projets en quelques minutes
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              title="🔐 Authentification complète"
              description="Email/password avec Better Auth v1.7. Vérification d'email optionnelle, reset avec révocation des sessions et administration native."
              highlight
            />
            <FeatureCard
              title="⚡ API 100% type-safe"
              description="tRPC v11 avec TanStack Query v5 pour des APIs entièrement typées. Autocomplétion partout, validation Zod, sérialisation SuperJSON."
              highlight
            />
            <FeatureCard
              title="✍️ Éditeur Lexical"
              description="Éditeur WYSIWYG moderne avec support Markdown. Export JSON/HTML/Texte. Système de gestion de contenu (articles) complet inclus."
              highlight
            />
            <FeatureCard
              title="🗃️ Prisma v7 + PostgreSQL"
              description="ORM moderne avec excellent DX. Migrations, Prisma Studio, types auto-générés. Client généré dans src/generated/prisma."
            />
            <FeatureCard
              title="📧 Emails avec Resend"
              description="Service d'envoi d'emails transactionnels prêt. Templates HTML personnalisés, gestion d'erreurs, logging automatique."
            />
            <FeatureCard
              title="🎨 UI moderne"
              description="TailwindCSS v4 + shadcn/ui (Radix UI). Dark mode avec next-themes. Composants accessibles et personnalisables. Responsive design."
            />
            <FeatureCard
              title="🔒 Sécurité renforcée"
              description="Protection native des tokens OAuth, HTML assaini, sessions sécurisées et environnement validé avec Zod."
            />
            <FeatureCard
              title="📊 Data Tables avancées"
              description="TanStack Table v8 pour des tableaux puissants. Tri, filtres, pagination. Exemple complet avec la gestion des articles."
            />
            <FeatureCard
              title="🛡️ Permissions"
              description="Rôles plateforme Better Auth, procédures tRPC dédiées et vérification de propriété côté serveur."
            />
          </div>
        </div>

        {/* Articles Section */}
        {publishedArticles.length > 0 && (
          <div className="mx-auto mt-32 w-full max-w-7xl">
            <div className="mb-12 text-center">
              <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                Articles récents
              </h2>
              <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
                Découvrez les dernières publications de notre blog
              </p>
            </div>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {publishedArticles.map((article) => (
                <ArticleCard key={article.id} article={article} />
              ))}
            </div>
            {allArticles.filter((a) => a.status === "PUBLISHED").length > 3 && (
              <div className="mt-12 text-center">
                <ShadLink href="/articles" variant={"outline"}>
                  Voir tous les articles
                </ShadLink>
              </div>
            )}
          </div>
        )}

        {/* Tech Stack */}
        <div className="mx-auto mt-32 max-w-7xl">
          <h2 className="text-center text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            Stack Technique
          </h2>
          <p className="mt-4 text-center text-lg text-zinc-600 dark:text-zinc-400">
            Technologies modernes et éprouvées
          </p>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <TechCategory
              title="Frontend"
              techs={[
                "Next.js 16.4.6",
                "React 19.3.1",
                "TypeScript 5",
                "TailwindCSS v4",
                "shadcn/ui",
                "Lexical v0.40"
              ]}
            />
            <TechCategory
              title="Backend"
              techs={[
                "tRPC v11",
                "TanStack Query v5",
                "Better Auth v1.7",
                "Admin natif",
                "Permissions serveur"
              ]}
            />
            <TechCategory
              title="Database"
              techs={["PostgreSQL", "Prisma v7", "@prisma/adapter-pg"]}
            />
            <TechCategory
              title="Tools"
              techs={[
                "Zod v4",
                "Resend",
                "React Hook Form",
                "date-fns",
                "sanitize-html"
              ]}
            />
          </div>

          <div className="mt-12 text-center">
            <p className="text-sm text-zinc-500 dark:text-zinc-500">
              + ESLint, Prettier, pnpm, et bien plus encore
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

/**
 * Composant pour afficher une carte de fonctionnalité.
 *
 * @param {Object} props - Les props du composant
 * @param {string} props.title - Le titre de la fonctionnalité
 * @param {string} props.description - La description de la fonctionnalité
 * @param {boolean} [props.highlight] - Mettre en avant la carte
 * @returns {JSX.Element} La carte de fonctionnalité
 */
function FeatureCard({
  title,
  description,
  highlight = false
}: {
  title: string;
  description: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-xl border p-6 transition-all hover:shadow-lg ${
        highlight
          ? "border-blue-200 bg-blue-50/50 dark:border-blue-900/50 dark:bg-blue-950/20"
          : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
      }`}
    >
      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        {title}
      </h3>
      <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        {description}
      </p>
    </div>
  );
}

/**
 * Composant pour afficher une catégorie de technologies.
 *
 * @param {Object} props - Les props du composant
 * @param {string} props.title - Le titre de la catégorie
 * @param {string[]} props.techs - La liste des technologies
 * @returns {JSX.Element} La catégorie de technologies
 */
function TechCategory({ title, techs }: { title: string; techs: string[] }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="mb-4 text-base font-bold text-zinc-900 dark:text-zinc-50">
        {title}
      </h3>
      <ul className="space-y-2">
        {techs.map((tech) => (
          <li
            key={tech}
            className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />
            {tech}
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Composant pour afficher une carte d'article.
 *
 * @param {Object} props - Les props du composant
 * @param {Object} props.article - L'article à afficher
 * @returns {JSX.Element} La carte d'article
 */
function ArticleCard({ article }: { article: ArticleWithAuthor }) {
  // Extraire un extrait du contenu
  const excerpt = article.bodyTxt ? makeExcerpt(article.bodyTxt, 150) : "";

  return (
    <Link
      href={`/articles/${article.slug}`}
      className="group rounded-xl border border-zinc-200 bg-white p-6 transition-all hover:border-zinc-300 hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <div className="flex h-full flex-col">
        <div className="flex-1">
          <h3 className="text-xl font-bold text-zinc-900 transition-colors group-hover:text-blue-600 dark:text-zinc-50 dark:group-hover:text-blue-400">
            {article.title}
          </h3>
          <p className="mt-3 line-clamp-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
            {excerpt}
          </p>
        </div>

        <div className="mt-6 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-500">
          <div className="flex items-center gap-4">
            {article.author && (
              <div className="flex items-center gap-1">
                <User className="h-3 w-3" />
                <span>{article.author.name}</span>
              </div>
            )}
            {article.publishedAt && (
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>
                  {new Date(article.publishedAt).toLocaleDateString("fr-FR", {
                    day: "numeric",
                    month: "short",
                    year: "numeric"
                  })}
                </span>
              </div>
            )}
          </div>
          <Badge variant="outline" className="text-xs">
            {article.status === "PUBLISHED" ? "Publié" : article.status}
          </Badge>
        </div>
      </div>
    </Link>
  );
}
