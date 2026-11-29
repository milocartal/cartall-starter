# Tests

Vitest couvre actuellement les permissions globales, limites de validation Article, JSON structuré, génération de slugs et rendus HTML/texte des emails. Playwright contient un smoke test du health check.

`pnpm test` exécute l'unitaire ; `pnpm test:coverage` produit la couverture ; `pnpm test:e2e` démarre Next.js et exécute Chromium. Les parcours auth, admin, organisations et CRUD avec PostgreSQL isolé restent dans la roadmap.
