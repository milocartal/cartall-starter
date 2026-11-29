# Roadmap Starter V2

Légende : `[x]` vérifié, `[-]` partiel, `[ ]` non implémenté. Une case n'est cochée que si le code et sa validation existent.

Dernière validation locale : 29 novembre 2026 (`pnpm check`, build, E2E, audit, schéma Prisma, Compose, images Docker et migrations sur PostgreSQL 17 isolé).

## Phase 1 — Stabilisation

- [x] Analyser la branche, le working tree et le diff avec `main`.
- [x] Supprimer l'API tRPC d'envoi arbitraire d'emails (commit de refonte existant vérifié).
- [x] Protéger la propriété et la visibilité publique des articles.
- [x] Corriger l'analyse ESLint du client Prisma généré.
- [x] Mettre Next.js à niveau vers une version corrigée et Better Auth vers 1.7 stable.
- [x] Ajouter scripts de contrôle, tests unitaires initiaux et CI.
- [x] Résorber les avis d'audit connus (`pnpm audit --prod` sans vulnérabilité connue).
- [-] Migrations validées sur PostgreSQL 17 vierge et isolé ; scénario de mise à niveau avec plusieurs comptes existants à ajouter.

Critères : génération Prisma, lint, typecheck, tests et build réussis ; audit documenté.

## Phase 2 — Architecture

- [x] Ajouter une configuration applicative publique typée.
- [x] Séparer validation client/serveur des variables et rendre Email optionnel.
- [x] Ajouter logs structurés expurgés et identifiants de requête tRPC.
- [x] Standardiser `publicProcedure`, `protectedProcedure` et `adminProcedure`.
- [-] Modulariser Articles et Auth ; composants historiques encore dans `src/components`.
- [ ] Ajouter `organizationProcedure` avec vérification d'appartenance.
- [ ] Évaluer puis appliquer le schéma Prisma multifichiers avec une migration relue.

## Phase 3 — Authentification

- [x] Email/mot de passe, vérification optionnelle, reset et révocation après reset.
- [x] Plugin Admin Better Auth, rôle global, bannissement natif et seed de promotion sécurisé.
- [x] Inscription publique ou désactivée par configuration (`invitation` bloque aussi l'inscription publique en attendant le module Invitations).
- [-] Changement d'email et suppression de compte disponibles dans l'API Better Auth, interfaces à créer.
- [x] Dashboard admin, utilisateurs paginés/recherchables, rôles, bannissement et révocation de sessions.
- [ ] Profil complet, avatar, sessions actives et révocation depuis l'interface.
- [ ] 2FA, codes de récupération, OAuth configurable et passkeys évaluées.
- [ ] Organizations, invitations, équipes et isolation multi-tenant.
- [ ] Consultation des organisations dans l'administration après implémentation du module.

## Phase 4 — Interface

- [x] Route publique paginée des articles et route publique par slug.
- [-] Layouts public/auth/dashboard existants ; settings et admin à structurer.
- [ ] Configuration de navigation centralisée et guards d'affichage.
- [ ] Composants de haut niveau et galerie de démonstration.
- [ ] DataTable serveur, URL state, export CSV et préférences.

## Phase 5 — Intégrations

- [x] Resend serveur uniquement, composants React Email, versions HTML/texte et preview locale.
- [-] Lexical présent ; validation JSON et assainissement HTML renforcés, format canonique à documenter.
- [ ] Storage S3/Garage et uploads présignés.
- [ ] Stripe, webhooks idempotents et entitlements manuels séparés.
- [ ] PDF Puppeteer avec protection SSRF et limites de ressources.
- [-] Audit persistant et interface filtrable ; rétention et append-only PostgreSQL à ajouter.

## Phase 6 — Industrialisation

- [x] Docker standalone multi-stage validé, utilisateur non-root UID 1001 et health check HTTP opérationnel.
- [x] PostgreSQL local via Compose ; services optionnels non imposés.
- [x] GitHub Actions et Renovate sans auto-merge.
- [x] Vitest et Playwright configurés avec smoke test de santé.
- [ ] Parcours E2E auth, organisations, admin et Articles sur base isolée.
- [-] Images Docker `runner` et `migration` validées ; documentation Coolify de Garage/Puppeteer à ajouter après leur implémentation.

## Phase 7 — Finalisation

- [x] README, conventions agents et documentation de base réécrits selon l'état réel.
- [ ] Documentation de chaque module optionnel après implémentation réelle.
- [ ] Analyse des dépendances inutilisées et suppression du code historique.
- [ ] Revue sécurité finale et tests multi-utilisateurs/multi-tenant.
- [ ] Cartographie des fichiers à assembler par le futur CLI (sans développer le CLI).
