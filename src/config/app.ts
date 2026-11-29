export const appConfig = {
  name: "Cart'All Starter",
  shortName: "Cart'All",
  description:
    "Starter Next.js monolithique, modulaire et sécurisé pour applications web.",
  locale: "fr-FR",
  language: "fr",
  timezone: "Europe/Paris",
  currency: "EUR",
  contact: {
    email: "contact@example.com"
  },
  identity: {
    logo: "/favicon.ico"
  },
  seo: {
    titleTemplate: "%s | Cart'All Starter",
    keywords: ["Next.js", "TypeScript", "tRPC", "Prisma", "Better Auth"]
  },
  features: {
    articles: true,
    email: true,
    organizations: false,
    storage: false,
    billing: false,
    pdf: false
  }
} as const;

export type AppConfig = typeof appConfig;
