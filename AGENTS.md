# Conventions de développement

## Architecture

- `src/app` contient les points d'entrée Next.js ; la logique métier appartient à `src/modules`.
- `src/components/ui` contient les primitives Shadcn, `src/components` les composants partagés.
- `src/server` est exclusivement serveur. Ajouter `server-only` aux services qui manipulent des secrets ou des accès externes.
- Éviter les barrel exports qui mélangent code client, partagé et serveur.

## Nommage et TypeScript

- Fichiers et routes en kebab-case, composants React en PascalCase, fonctions et variables en camelCase.
- TypeScript strict ; ne pas introduire `any` pour contourner une erreur.
- Valider toute entrée externe avec Zod et imposer des tailles maximales.

## Prisma

- Le schéma est la source de vérité ; le client généré dans `src/generated` ne doit jamais être édité.
- Ne jamais lancer `db push`, réinitialiser une base ou appliquer une migration destructive sans accord explicite.
- Créer des index correspondant aux accès, définir les suppressions et utiliser une transaction pour les invariants multi-requêtes.
- Les migrations doivent être générées, relues et versionnées séparément.

## tRPC et sécurité

- `publicProcedure` n'autorise que des données réellement publiques.
- `protectedProcedure` garantit seulement l'authentification ; utiliser `adminProcedure` pour l'administration.
- Vérifier propriété, appartenance à l'organisation et permission dans le service ou middleware serveur.
- Ne jamais accepter un auteur, rôle, ancien statut, prix ou droit transmis par le client comme autorité.
- Ne pas exposer secrets, tokens, mots de passe, emails inutiles ni erreurs internes dans les logs ou réponses.

## Tests et validation

- Placer les tests unitaires dans `tests/unit` et les parcours Playwright dans `tests/e2e`.
- Couvrir en priorité permissions, isolation, propriété, validation, transitions d'état et erreurs.
- Avant livraison : `pnpm check` puis `pnpm build`. Exécuter `pnpm test:e2e` lorsque le parcours web est concerné.

## Modularité

- Chaque module documente responsabilités, dépendances, variables, modèles, routes, permissions, tests et suppression.
- Ne pas ajouter de wrapper ou de couche Repository sans besoin métier concret.
- Un feature flag contrôle l'interface et l'activation d'un module, jamais l'autorisation.

## Secrets

- Ne jamais commiter `.env`, credentials, tokens ou données personnelles réelles.
- Documenter uniquement des placeholders dans `.env.example`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
