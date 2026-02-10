import Link from "next/link";
import { getSession } from "@/auth";
import { Footer } from "@/components/navigation";

export default async function Home() {
  const session = await getSession();

  return (
    <div className="flex min-h-screen flex-col bg-linear-to-b from-zinc-50 to-white dark:from-zinc-950 dark:to-black w-full">
      {/* Header */}
      <header className="border-b border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
            Cart&apos;All Starter
          </h2>
          <nav className="flex gap-4">
            {session ? (
              <Link
                href="/dashboard"
                className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Get Started
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex flex-1 flex-col items-center justify-center px-6 py-24">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-5xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 sm:text-6xl">
            Build faster with{" "}
            <span className="bg-linear-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent dark:from-blue-400 dark:to-cyan-400">
              Cart&apos;All Starter
            </span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-zinc-600 dark:text-zinc-400">
            Un starter Next.js production-ready avec authentification complète,
            tRPC, Prisma et plus encore. Commencez votre projet en quelques
            minutes.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Link
              href="/register"
              className="rounded-lg bg-zinc-900 px-6 py-3 text-base font-semibold text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Get Started
            </Link>
            <a
              href="https://github.com/milocartal/cartall-starter"
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-zinc-300 px-6 py-3 text-base font-semibold text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
            >
              View on GitHub
            </a>
          </div>
        </div>

        {/* Features Grid */}
        <div className="mx-auto mt-32 max-w-7xl">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            <FeatureCard
              title="🔐 Auth Complete"
              description="Email/password, OAuth providers, email verification, password reset - tout est prêt."
            />
            <FeatureCard
              title="⚡ Type-safe API"
              description="tRPC pour des APIs 100% type-safe entre client et serveur."
            />
            <FeatureCard
              title="🗃️ Prisma ORM"
              description="Base de données PostgreSQL avec Prisma pour une DX exceptionnelle."
            />
            <FeatureCard
              title="📧 Resend Emails"
              description="Emails transactionnels prêts à l'emploi avec Resend."
            />
            <FeatureCard
              title="🎨 Tailwind + shadcn"
              description="Design system moderne avec Tailwind CSS et composants shadcn/ui."
            />
            <FeatureCard
              title="✅ Production Ready"
              description="Architecture éprouvée, sécurisée et scalable."
            />
          </div>
        </div>

        {/* Tech Stack */}
        <div className="mx-auto mt-32 max-w-4xl">
          <h2 className="text-center text-2xl font-bold text-zinc-900 dark:text-zinc-50">
            Stack Technique
          </h2>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-400">
            {[
              "Next.js",
              "TypeScript",
              "tRPC",
              "Prisma",
              "Better Auth",
              "PostgreSQL",
              "Tailwind CSS",
              "shadcn/ui",
              "Resend",
              "Zod"
            ].map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-zinc-200 px-4 py-2 dark:border-zinc-800"
              >
                {tech}
              </span>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

function FeatureCard({
  title,
  description
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-6 transition-shadow hover:shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
        {description}
      </p>
    </div>
  );
}
