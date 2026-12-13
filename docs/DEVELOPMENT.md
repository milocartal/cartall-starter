# Développement

Installer avec `pnpm install --frozen-lockfile`, copier `.env.example`, démarrer PostgreSQL avec `docker compose up -d postgres`, puis exécuter `pnpm db:generate` et `pnpm dev`.

Commandes principales : `pnpm lint`, `pnpm typecheck`, `pnpm format:check`, `pnpm test`, `pnpm test:integration`, `pnpm test:coverage`, `pnpm test:e2e`, `pnpm build` et `pnpm check`. `pnpm analyze:unused` exécute Knip, `pnpm validate:modules` valide la cartographie et `pnpm test:migrations` vérifie un upgrade additif.

Les commandes de migration et d’intégration doivent toujours recevoir une `DATABASE_URL` de développement explicite. Le vérificateur d’upgrade exige en plus `MIGRATION_TEST_ALLOW=true` et refuse un hostname autre que `localhost`, `127.0.0.1` ou `::1`. Garage et PDF sont opt-in via leurs variables de test ; les suites standards ne contactent aucun fournisseur externe.

Pour valider le navigateur sur le build de production, compiler et démarrer avec la même URL publique, par exemple `NEXT_PUBLIC_APP_URL=http://localhost:3011 pnpm build`, puis `PLAYWRIGHT_USE_BUILD=true PLAYWRIGHT_PORT=3011 pnpm test:e2e`. Cette égalité d’origine est obligatoire pour WebAuthn.

Ne pas modifier `src/generated`. Toute évolution de schéma passe par une migration relue ; `db:push` est réservé aux prototypes jetables et ne doit pas cibler une base partagée.
