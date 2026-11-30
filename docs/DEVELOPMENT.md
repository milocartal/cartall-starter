# Développement

Installer avec `pnpm install --frozen-lockfile`, copier `.env.example`, démarrer PostgreSQL avec `docker compose up -d postgres`, puis exécuter `pnpm db:generate` et `pnpm dev`.

Commandes principales : `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm test:coverage`, `pnpm build` et `pnpm check`.

Ne pas modifier `src/generated`. Toute évolution de schéma passe par une migration relue ; `db:push` est réservé aux prototypes jetables et ne doit pas cibler une base partagée.
