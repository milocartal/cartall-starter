# Cart'All Starter V2

Starter full-stack Next.js monolithique et modulaire. Cette branche stabilise le socle destiné à devenir la référence technique d'un futur `create-cartall-app` ; le CLI n'est pas encore développé.

## État actuel

Fonctionnel aujourd'hui :

- Next.js App Router, React, TypeScript et Tailwind CSS ;
- tRPC, TanStack Query, Prisma et PostgreSQL ;
- Better Auth email/mot de passe, vérification d'email optionnelle, reset, administration et journal d'activité ;
- module Articles de démonstration avec propriété serveur, brouillons privés, HTML assaini et routes publiques ;
- Resend/React Email optionnels, logs Pino expurgés, tests Vitest, CI et image Docker standalone.

Encore planifié : organisations/équipes, profil et sessions utilisateur, S3/Garage, Stripe, PDF, rétention Audit, DataTable serveur et parcours E2E auth complets. Voir [docs/ROADMAP.md](docs/ROADMAP.md).

## Prérequis

- Node.js 22.12 à 26
- pnpm 11
- PostgreSQL 17 recommandé

## Démarrage

```bash
pnpm install --frozen-lockfile
cp .env.example .env
docker compose up -d postgres
pnpm db:generate
pnpm db:migrate
pnpm dev
```

Relire toute migration avant de l'appliquer. Aucune migration potentiellement destructive ne doit être exécutée automatiquement en production.

## Validation

```bash
pnpm check
pnpm build
pnpm test:e2e
```

`pnpm check` génère Prisma puis exécute ESLint, TypeScript, Prettier et les tests unitaires. Playwright est séparé car il démarre l'application.

## Premier administrateur

1. Créer un compte normalement et vérifier son adresse email.
2. Définir `SEED_ADMIN_EMAIL` avec cette adresse.
3. Exécuter `pnpm db:seed`.

Le seed ne crée jamais de compte ni de mot de passe prédéfini ; il promeut uniquement un utilisateur vérifié existant.

## Déploiement

Le `Dockerfile` produit une image Next.js standalone exécutée par un utilisateur non-root. Le endpoint `/api/health` sert au health check. Les migrations sont une étape de release explicite (`pnpm db:deploy`), pas une commande de démarrage du conteneur.

Documentation : [architecture](docs/ARCHITECTURE.md), [sécurité](docs/SECURITY.md), [développement](docs/DEVELOPMENT.md), [déploiement](docs/DEPLOYMENT.md), [authentification](docs/AUTHENTICATION.md) et [tests](docs/TESTING.md).
