# Roadmap Starter V2

Légende : `[x]` vérifié, `[-]` partiel, `[ ]` non implémenté. Une case n'est cochée que si le code et sa validation existent.

Dernière validation locale : 30 novembre 2026 (`pnpm check`, build, smoke E2E, schéma Prisma sans dérive, 8 migrations, 21 tests d'intégration sur PostgreSQL 17 isolé, images Docker runner et maintenance opérationnelles).

## Consolidation Organizations et sécurité

- [x] Bloquer la suppression du seul owner et vérifier le parcours d'inscription sur invitation.
- [x] Appliquer les permissions de lecture aux membres, invitations et équipes, avec minimisation des données personnelles.
- [x] Attribuer organisation et ressource réelles aux audits natifs, avec reprises idempotentes.
- [x] Protéger les audits en append-only et fournir une purge transactionnelle à rétention configurable.
- [x] Centraliser les limites Organizations/Teams et partager les permissions métier extensibles Better Auth.
- [x] Couvrir ces règles sur PostgreSQL isolé et documenter leurs points d'intégration.

## Phase 1 — Stabilisation

- [x] Analyser la branche, le working tree et le diff avec `main`.
- [x] Supprimer l'API tRPC d'envoi arbitraire d'emails (commit de refonte existant vérifié).
- [x] Protéger la propriété et la visibilité publique des articles.
- [x] Corriger l'analyse ESLint du client Prisma généré.
- [x] Mettre Next.js à niveau vers une version corrigée et Better Auth vers 1.7 stable.
- [x] Ajouter scripts de contrôle, tests unitaires initiaux et CI.
- [x] Résorber les avis d'audit connus (`pnpm audit --prod` sans vulnérabilité connue).
- [x] Migrations et permissions validées sur PostgreSQL 17 vierge et isolé, y compris plusieurs comptes et organisations.
- [x] Fiabiliser les emails Auth, l'audit natif Admin, la suppression avec ressources, les URL Docker/Coolify, Resend et le rate limiting partagé.

Critères : génération Prisma, lint, typecheck, tests et build réussis ; audit documenté.

## Phase 2 — Architecture

- [x] Ajouter une configuration applicative publique typée.
- [x] Séparer validation client/serveur des variables et rendre Email optionnel.
- [x] Ajouter logs structurés expurgés et identifiants de requête tRPC.
- [x] Standardiser `publicProcedure`, `protectedProcedure` et `adminProcedure`.
- [x] Modulariser Articles, Auth et Editor avec frontières client, partagé et serveur explicites.
- [x] Ajouter `organizationProcedure` avec organisation explicite et vérification d'appartenance.
- [x] Adopter le schéma Prisma multifichiers natif sans modifier l'historique des migrations ni le schéma SQL.

## Phase 3 — Authentification

- [x] Email/mot de passe, vérification optionnelle, reset et révocation après reset.
- [x] Plugin Admin Better Auth, rôle global, bannissement natif et seed de promotion sécurisé.
- [x] Inscription publique, désactivée ou limitée à une invitation valide par configuration.
- [x] Settings complet : profil, nom, email, mot de passe, sessions, préférences, sécurité et suppression contrôlée.
- [x] Dashboard admin, utilisateurs paginés/recherchables, rôles, bannissement et révocation de sessions.
- [-] Profil et sessions complets ; contrat avatar prêt, upload différé jusqu'au module Storage.
- [ ] 2FA, codes de récupération, OAuth configurable et passkeys évaluées.
- [x] Organizations, invitations email, rôles, équipes et isolation multi-tenant.
- [x] Consultation des organisations, membres et équipes dans l'administration globale.

## Phase 4 — Interface

- [x] Route publique paginée des articles et route publique par slug.
- [x] Layouts public/auth/dashboard, espace Settings et administration structurés.
- [x] Configuration de navigation centralisée et guards d'affichage.
- [x] Composants de haut niveau, shell responsive et galerie de démonstration.
- [x] DataTable client/serveur, recherche, tri, filtres, URL state, sélection, export CSV et préférences optionnelles.

## Phase 5 — Intégrations

- [x] Resend serveur uniquement, composants React Email, versions HTML/texte et preview locale.
- [-] Lexical présent ; validation JSON et assainissement HTML renforcés, format canonique à documenter.
- [x] Storage S3/Garage privé, uploads présignés, validation réelle, avatars/logos et nettoyage.
- [ ] Stripe, webhooks idempotents et entitlements manuels séparés.
- [ ] PDF Puppeteer avec protection SSRF et limites de ressources.
- [x] Audit persistant, interface filtrable, rétention configurable et protection append-only PostgreSQL.

## Phase 6 — Industrialisation

- [x] Docker standalone multi-stage validé, utilisateur non-root UID 1001 et health check HTTP opérationnel.
- [x] PostgreSQL local via Compose ; services optionnels non imposés.
- [x] GitHub Actions et Renovate sans auto-merge.
- [x] Vitest et Playwright configurés avec smoke test de santé.
- [-] Tests PostgreSQL Auth/Admin/permissions/Articles/Organizations ajoutés ; parcours navigateur complets à ajouter.
- [-] Images Docker `runner` et `migration` validées ; target `maintenance` et documentation Garage/Coolify ajoutés, Puppeteer restant à traiter.

## Phase 7 — Finalisation

- [x] README, conventions agents et documentation de base réécrits selon l'état réel.
- [-] Documentation des modules implémentés ajoutée ; Billing et PDF restent à documenter après leur implémentation.
- [ ] Analyse des dépendances inutilisées et suppression du code historique.
- [-] Tests multi-utilisateurs/multi-tenant ajoutés ; revue sécurité finale à réaliser après les modules restants.
- [ ] Cartographie des fichiers à assembler par le futur CLI (sans développer le CLI).
