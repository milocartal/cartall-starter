# Déploiement Docker et Coolify

Construire l'image avec `docker build --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com -t cartall-starter .`. Dans Coolify, définir la même URL publique pour le build argument `NEXT_PUBLIC_APP_URL` et les variables runtime `NEXT_PUBLIC_APP_URL`, `APP_URL` et `BETTER_AUTH_URL`. Exposer le port 3000 et utiliser `/api/health` comme health check.

Exécuter `pnpm db:deploy` comme étape de release contrôlée après sauvegarde et revue des migrations. Le conteneur applicatif ne lance jamais automatiquement Prisma Migrate.

Le target Docker `migration` contient Prisma pour un job de release séparé : `docker build --target migration -t cartall-migrate .`, puis exécuter l'image avec la vraie `DATABASE_URL`. Le target final `runner` reste minimal et ne contient pas les outils de développement.

Les targets `runner`, `migration` et `maintenance` sont vérifiés localement : le runner répond avec un statut HTTP 200 sur `/api/health` sous l'utilisateur non-root `nextjs` (UID 1001), le job de migration applique les migrations sur PostgreSQL 17 avant de confirmer que le schéma est à jour, et l'image de maintenance génère correctement le client Prisma. Le target `maintenance` contient les scripts TypeScript et peut exécuter `pnpm storage:cleanup` ou `pnpm audit:purge` dans un job planifié séparé.

Le module Email peut être désactivé avec `EMAIL_PROVIDER=disabled`. Storage peut rester désactivé avec `STORAGE_PROVIDER=disabled`. Stripe et Puppeteer ne sont pas encore inclus et ne doivent pas être déclarés fonctionnels.

Lorsque `EMAIL_PROVIDER=resend`, le démarrage échoue volontairement si la clé `RESEND_API_KEY`, l'adresse `RESEND_FROM_EMAIL` ou le nom `RESEND_FROM_NAME` manque ou est invalide. Le rate limiting Better Auth est partagé entre réplicas via PostgreSQL. Si Coolify transmet une chaîne `X-Forwarded-For` comportant plusieurs sauts, renseigner les IP/CIDR exacts des proxies dans `AUTH_TRUSTED_PROXY_IPS` ; ne jamais autoriser un réseau plus large que l'infrastructure proxy réelle.

## Garage et Storage dans Coolify

Créer dans Garage un bucket privé et une clé limitée à ce bucket. Renseigner dans l'application `STORAGE_PROVIDER=s3`, l'URL interne de l'API S3 comme `S3_ENDPOINT`, la région Garage, le bucket, les deux identifiants et `S3_FORCE_PATH_STYLE=true`. L'endpoint doit être joignable depuis le conteneur applicatif ; il n'a pas besoin d'être exposé publiquement pour les téléchargements serveur, mais les URLs PUT présignées doivent être joignables par le navigateur. Utiliser alors un endpoint HTTPS public dédié ou routé par Coolify.

Configurer le CORS du bucket uniquement pour les origines exactes de `NEXT_PUBLIC_APP_URL`, les méthodes `PUT` et `GET`, et les en-têtes `content-type` et `x-amz-meta-upload-id`. Ne pas rendre le bucket public et ne pas employer `*` en production. Les horloges de Garage, du serveur et du navigateur doivent être synchronisées pour les signatures.

Construire l'image de maintenance avec `docker build --target maintenance -t cartall-maintenance .`, lui fournir les mêmes variables PostgreSQL/S3 au runtime, puis planifier `pnpm storage:cleanup`. Planifier séparément `pnpm audit:purge`; aucun nettoyage ne s'exécute dans le processus web. Appliquer d'abord la migration additive Storage via le target `migration`.
