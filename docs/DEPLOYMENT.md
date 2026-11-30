# Déploiement Docker et Coolify

Construire l'image avec `docker build --build-arg NEXT_PUBLIC_APP_URL=https://app.example.com -t cartall-starter .`. Dans Coolify, définir la même URL publique pour le build argument `NEXT_PUBLIC_APP_URL` et les variables runtime `NEXT_PUBLIC_APP_URL`, `APP_URL` et `BETTER_AUTH_URL`. Exposer le port 3000 et utiliser `/api/health` comme health check.

Exécuter `pnpm db:deploy` comme étape de release contrôlée après sauvegarde et revue des migrations. Le conteneur applicatif ne lance jamais automatiquement Prisma Migrate.

Le target Docker `migration` contient Prisma pour un job de release séparé : `docker build --target migration -t cartall-migrate .`, puis exécuter l'image avec la vraie `DATABASE_URL`. Le target final `runner` reste minimal et ne contient pas les outils de développement.

Les deux targets sont vérifiés localement : le runner répond avec un statut HTTP 200 sur `/api/health` sous l'utilisateur non-root `nextjs` (UID 1001), et le job de migration applique les trois migrations sur PostgreSQL 17 avant de confirmer que le schéma est à jour.

Le module Email peut être désactivé avec `EMAIL_PROVIDER=disabled`. Storage, Stripe, Garage et Puppeteer ne sont pas encore inclus dans l'image et ne doivent pas être déclarés fonctionnels.

Lorsque `EMAIL_PROVIDER=resend`, le démarrage échoue volontairement si la clé `RESEND_API_KEY`, l'adresse `RESEND_FROM_EMAIL` ou le nom `RESEND_FROM_NAME` manque ou est invalide. Le rate limiting Better Auth est partagé entre réplicas via PostgreSQL. Si Coolify transmet une chaîne `X-Forwarded-For` comportant plusieurs sauts, renseigner les IP/CIDR exacts des proxies dans `AUTH_TRUSTED_PROXY_IPS` ; ne jamais autoriser un réseau plus large que l'infrastructure proxy réelle.
