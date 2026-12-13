# Roadmap Starter V2

Légende : `[x]` vérifié, `[-]` partiel, `[ ]` non implémenté. Une case n'est cochée que si le code et sa validation existent.

Dernière validation locale : 8 décembre 2026 (31 tests unitaires, 29 tests d’intégration PostgreSQL actifs, 4 tests Garage, génération PDF Chromium, 11 parcours Playwright sur build de production, upgrade des 13 migrations, audit sans vulnérabilité connue et quatre targets Docker validés).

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
- [x] Profil, sessions et avatar Storage validé complets.
- [x] 2FA TOTP, codes de récupération chiffrés et verrouillage testés sur PostgreSQL.
- [x] OAuth GitHub/Google configurable avec validation des couples de credentials.
- [x] Passkeys natives avec origin/RP ID stricts et parcours WebAuthn vérifié dans Chromium avec un authentificateur virtuel.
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
- [x] Lexical canonique : JSON borné, HTML/texte reconstruits côté serveur, images Storage autorisées et isolées.
- [x] Storage S3/Garage privé durci : objets temporaires/finals séparés, copie conditionnelle, validation en flux, leases, quotas, suppression rejouable, CORS vérifié et composants de gestion.
- [x] Stripe optionnel via Better Auth : Checkout, portail, abonnements User/Organization, webhooks signés/idempotents, plans, essais et entitlements manuels séparés.
- [x] PDF Puppeteer Core optionnel : templates maîtrisés, Buffer/téléchargement, Email/Storage, SSRF, timeout, concurrence, limites et image Chromium dédiée.
- [x] Audit persistant, interface filtrable, rétention configurable et protection append-only PostgreSQL.

## Phase 6 — Industrialisation

- [x] Docker standalone multi-stage validé, utilisateur non-root UID 1001 et health check HTTP opérationnel.
- [x] PostgreSQL local via Compose ; services optionnels non imposés.
- [x] GitHub Actions et Renovate sans auto-merge.
- [x] Vitest et Playwright configurés avec santé, thème, Auth avancée, Admin, Organizations, Articles, isolation multi-utilisateur, accessibilité et responsive.
- [x] Tests PostgreSQL Auth/Admin/permissions/Articles/Organizations et parcours navigateur métier exécutés sur build de production.
- [x] Images Docker `runner`, `migration`, `maintenance` et `pdf-runner` validées localement et dans un job CI dédié.
- [x] Upgrade additif des 13 migrations vérifié depuis la version précédente dans un schéma PostgreSQL temporaire avec données sentinelles.
- [x] Intégrations Garage et Chromium/PDF testées dans des environnements isolés.

## Phase 7 — Finalisation

- [x] README, conventions agents et documentation de base réécrits selon l'état réel.
- [x] Documentation des modules implémentés, dont Billing, PDF, Auth avancée et Editor canonique.
- [x] Analyse Knip des fichiers/dépendances/imports, suppression des composants historiques inutilisés et audit de production sans vulnérabilité connue.
- [x] Tests multi-utilisateurs/multi-tenant, revue des secrets, SSRF, Storage, rate limiting, WebAuthn et audit finalisés.
- [x] Cartographie lisible par machine des 15 modules, points d’assemblage et relations Prisma, sans développer le CLI.
- [x] Six configurations de référence validées pour fermeture des dépendances, variables, migrations, scripts, tests, Docker et relations Prisma à élaguer.
- [-] Suppression physique et compilation de chaque sélection : modifications nécessaires documentées ; à exécuter par le futur assembleur, car les imports statiques, le schéma d’environnement et la baseline historique ne sont pas encore générés par profil.
