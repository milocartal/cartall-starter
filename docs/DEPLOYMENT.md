# Déploiement Docker et Coolify

Construire l'image avec `docker build --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com -t cartall-starter .`. Dans Coolify, définir la même URL publique pour le build argument `NEXT_PUBLIC_APP_URL` et les variables runtime `NEXT_PUBLIC_APP_URL`, `APP_URL` et `BETTER_AUTH_URL`. Exposer le port 3000 et utiliser `/api/health` comme health check.

Exécuter `pnpm db:deploy` comme étape de release contrôlée après sauvegarde et revue des migrations. Le conteneur applicatif ne lance jamais automatiquement Prisma Migrate.

Le target Docker `migration` contient Prisma pour un job de release séparé : `docker build --target migration -t cartall-migrate .`, puis exécuter l'image avec la vraie `DATABASE_URL`. Le target final `runner` reste minimal et ne contient pas les outils de développement.

Les targets `runner`, `migration`, `maintenance` et `pdf-runner` sont vérifiés localement et construits par la CI : le runner répond avec un statut HTTP 200 sur `/api/health` sous l'utilisateur non-root `nextjs` (UID 1001), le job de migration contient l’historique Prisma, l'image de maintenance génère correctement le client et l’image PDF installe Chromium. Le target `maintenance` contient les scripts TypeScript et peut exécuter `pnpm storage:cleanup` ou `pnpm audit:purge` dans un job planifié séparé.

Les modules Email, Storage, Billing et PDF peuvent rester désactivés respectivement avec `EMAIL_PROVIDER=disabled`, `STORAGE_PROVIDER=disabled`, `BILLING_PROVIDER=disabled` et `PDF_PROVIDER=disabled`. Le runner standard ne contient pas Chromium.

La 2FA et les passkeys restent désactivées avec `AUTH_TWO_FACTOR_ENABLED=false` et `AUTH_PASSKEY_ENABLED=false`. En production, WebAuthn exige HTTPS et un domaine stable. `AUTH_PASSKEY_RP_ID` peut être omis pour utiliser le hostname de `APP_URL`; s'il est fourni, il doit être ce hostname ou l'un de ses domaines parents. Ne changez pas le RP ID après l'enrôlement sans stratégie de migration, car les passkeys existantes ne fonctionneraient plus.

OAuth s'active par fournisseur lorsque le client ID et le secret sont tous deux présents. Déclarer auprès de GitHub et Google les callbacks exacts `https://app.example.com/api/auth/callback/github` et `https://app.example.com/api/auth/callback/google`. Ne jamais placer ces secrets dans les build arguments ou dans une variable `NEXT_PUBLIC_*`.

## Stripe et Billing dans Coolify

Fournir les secrets Stripe uniquement au runtime du serveur : clé secrète, secret de signature webhook et Price IDs des plans. Pointer le webhook Stripe vers `https://<domaine>/api/auth/stripe/webhook` et sélectionner les quatre événements documentés dans le module Billing. Utiliser d'abord des clés `sk_test_` et un compte de test isolé ; le build n'a besoin d'aucune clé lorsque Billing est désactivé.

Ne jamais exposer `STRIPE_SECRET_KEY` ou `STRIPE_WEBHOOK_SECRET` comme build argument `NEXT_PUBLIC_*`. Conserver plusieurs réplicas sur la même base PostgreSQL : le registre de claims partagé garantit la déduplication entre instances. Les réponses 409 sur une livraison déjà en cours sont volontaires et demandent à Stripe de retenter.

## PDF dans Docker et Coolify

Utiliser la target `pdf-runner` uniquement si PDF est activé. Elle ajoute Chromium et les polices système au runner non-root, puis définit `PDF_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium`. Le runner par défaut reste léger. Fixer une limite mémoire de conteneur adaptée au nombre `PDF_MAX_CONCURRENT` et commencer à 1 ; une limite applicative ne remplace pas le cgroup Docker.

Les ressources distantes sont désactivées par défaut. Si un CDN est indispensable, autoriser son hostname exact, ne jamais autoriser `*`, et contrôler sa résolution depuis le réseau du conteneur. Aucun endpoint ne doit accepter une URL ou un bloc HTML arbitraire à rendre.

Lorsque `EMAIL_PROVIDER=resend`, le démarrage échoue volontairement si la clé `RESEND_API_KEY`, l'adresse `RESEND_FROM_EMAIL` ou le nom `RESEND_FROM_NAME` manque ou est invalide. Le rate limiting Better Auth est partagé entre réplicas via PostgreSQL. Si Coolify transmet une chaîne `X-Forwarded-For` comportant plusieurs sauts, renseigner les IP/CIDR exacts des proxies dans `AUTH_TRUSTED_PROXY_IPS` ; ne jamais autoriser un réseau plus large que l'infrastructure proxy réelle.

## Garage et Storage dans Coolify

Créer dans Garage un bucket privé et une clé limitée à ce bucket. Renseigner dans l'application `STORAGE_PROVIDER=s3`, l'URL interne de l'API S3 comme `S3_ENDPOINT`, la région Garage, le bucket, les deux identifiants et `S3_FORCE_PATH_STYLE=true`. L'endpoint doit être joignable depuis le conteneur applicatif ; il n'a pas besoin d'être exposé publiquement pour les téléchargements serveur, mais les URLs PUT présignées doivent être joignables par le navigateur. Utiliser alors un endpoint HTTPS public dédié ou routé par Coolify.

Configurer le CORS du bucket uniquement pour l'origine exacte de `NEXT_PUBLIC_APP_URL`, la méthode `PUT` et l'en-tête `content-type`. Les téléchargements passent par une redirection serveur signée et ne nécessitent pas d'autoriser `GET` depuis le navigateur sur le bucket. Valider la règle avec `pnpm storage:verify`. Ne pas rendre le bucket public et ne pas employer `*` en production. Les horloges de Garage, du serveur et du navigateur doivent être synchronisées pour les signatures.

Construire l'image de maintenance avec `docker build --target maintenance -t cartall-maintenance .`, lui fournir les mêmes variables PostgreSQL/S3 au runtime, puis planifier `pnpm storage:cleanup`. Planifier séparément `pnpm audit:purge`; aucun nettoyage ne s'exécute dans le processus web. Appliquer d'abord la migration additive Storage via le target `migration`.
