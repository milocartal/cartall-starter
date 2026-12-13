# Tests

`pnpm test` exécute 31 tests unitaires. Ils couvrent permissions globales et d’organisation, paramètres URL des tables, validation Storage en flux, JSON Lexical canonique, sécurité PDF/SSRF, configuration OAuth, génération de slugs, audit natif et rendus Email.

`pnpm test:integration` requiert une base PostgreSQL 17 isolée et migrée. Les 29 tests actifs couvrent notamment propriété et publication Article, pagination/recherche, Admin, audit Better Auth, profil, préférences, mot de passe, sessions, 2FA, Passkey, Billing/webhooks, blocage du seul owner, invitations, minimisation des données, rôles, Teams, fichiers privés, isolation entre organisations et rétention append-only. Les cinq tests conditionnels sont ignorés lorsque leurs fournisseurs externes ne sont pas activés.

Les intégrations externes ont leurs commandes isolées :

- le test Garage effectue réellement les PUT présignés, validations concurrentes, quotas et suppressions (`4` tests avec `STORAGE_S3_INTEGRATION=true`) ;
- le test PDF lance un vrai Chromium et inspecte le document produit (`PDF_INTEGRATION=true`) ;
- `pnpm test:migrations` refuse toute URL non-loopback, crée un schéma temporaire, rejoue les 13 migrations depuis la version précédente, vérifie les données sentinelles puis supprime ce schéma ;
- `pnpm validate:modules` contrôle les 15 manifestes et les 6 configurations de référence sans créer de copies permanentes.

`pnpm test:e2e` démarre Next.js et exécute 11 parcours Chromium. Avec `PLAYWRIGHT_USE_BUILD=true`, ils ciblent le build de production. Ils couvrent santé, absence de fuite d’environnement client, thème, 2FA, inscription/connexion Passkey avec authentificateur virtuel, Organizations/Teams, publication et suppression Article, accès public, refus d’accès croisés, vues Admin/Audit, WCAG A/AA, clavier et viewport 360 px. Les comptes, articles et organisations créés par le parcours métier sont nettoyés transactionnellement dans la base de test.

La CI fournit PostgreSQL 17, Garage et Chromium isolés, exécute analyse statique, migration, intégration, build et Playwright, puis construit séparément les quatre targets Docker. Aucun test ne cible une base ou un service de production.
