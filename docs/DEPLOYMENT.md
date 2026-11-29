# Déploiement Docker et Coolify

Construire l'image avec `docker build -t cartall-starter .`. Configurer les variables de `.env.example` dans Coolify, exposer le port 3000 et utiliser `/api/health` comme health check.

Exécuter `pnpm db:deploy` comme étape de release contrôlée après sauvegarde et revue des migrations. Le conteneur applicatif ne lance jamais automatiquement Prisma Migrate.

Le target Docker `migration` contient Prisma pour un job de release séparé : `docker build --target migration -t cartall-migrate .`, puis exécuter l'image avec la vraie `DATABASE_URL`. Le target final `runner` reste minimal et ne contient pas les outils de développement.

Les deux targets sont vérifiés localement : le runner répond avec un statut HTTP 200 sur `/api/health` sous l'utilisateur non-root `nextjs` (UID 1001), et le job de migration applique les trois migrations sur PostgreSQL 17 avant de confirmer que le schéma est à jour.

Le module Email peut être désactivé avec `EMAIL_PROVIDER=disabled`. Storage, Stripe, Garage et Puppeteer ne sont pas encore inclus dans l'image et ne doivent pas être déclarés fonctionnels.
