# Tests

Vitest couvre les permissions globales, limites de validation Article, JSON structuré, génération de slugs, audit natif et rendus HTML/texte des emails. La suite `pnpm test:integration` applique les migrations sur PostgreSQL et vérifie propriété Article, visibilité publique, permissions Admin, audit Better Auth, profil, préférences, changement de mot de passe, sessions, stratégie de suppression, invitations, rôles Organization, Teams et isolation entre organisations. Playwright contient un smoke test du health check.

`pnpm test` exécute l'unitaire ; `pnpm test:integration` requiert une base PostgreSQL migrée ; `pnpm test:coverage` produit la couverture ; `pnpm test:e2e` démarre Next.js et exécute Chromium. La CI fournit PostgreSQL 17, applique les migrations et exécute les tests d'intégration. Les parcours navigateur complets Auth, Admin, Organizations et CRUD restent dans la roadmap.
