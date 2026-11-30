# Modules

- Socle : Next.js, TypeScript, Tailwind, Shadcn, Zod, configuration, layouts et outillage.
- Optionnels : Prisma/tRPC, Auth/Admin, Organizations, Email, Storage, Billing, PDF, Editor, Audit et Docker.
- Démonstration : Articles, dashboard et composants. La DataTable transversale reste dans le socle UI et ses colonnes métier dans chaque module.

Un module n'est extractible que lorsque ses dépendances, variables, modèles, routes, permissions, tests, installation, suppression et migrations sont documentés. Articles, Auth, Admin, Audit, Design System, Editor, Email, Organizations et Storage possèdent maintenant une frontière de code explicite. Ils restent intégrés au monolithe : l'objectif est une extraction future contrôlée, pas un monorepo anticipé.

Les dépendances vont des pages vers les modules, puis des modules serveur vers l'infrastructure partagée. Un module client ne dépend jamais d'un fichier `server` ; un module serveur peut utiliser Prisma, le logger et les intégrations externes. Les routeurs tRPC restent dans `src/server/api/routers` afin de conserver un point d'assemblage unique.
