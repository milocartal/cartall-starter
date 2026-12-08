# Cartographie des modules

Cette cartographie prépare l'assemblage futur de Create Cart'All App sans implémenter le CLI ni dupliquer le starter. La source lisible par machine est `configurations/modules.json`; les six sélections sont dans `configurations/reference-configurations.json`. `pnpm validate:modules` vérifie les chemins, dépendances npm et internes, variables, scripts, migrations, tests, targets Docker, héritages de profils et relations Prisma à élaguer.

## Frontières et dépendances

| Module          | Fichiers propriétaires principaux                                                     | Dépendances internes                       | Dépendances npm spécifiques               | Variables                              |
| --------------- | ------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------- | -------------------------------------- |
| `core`          | `src/app` racine, `src/config`, `src/env.ts`, `src/lib/utils.ts`                      | —                                          | Next.js, React, Zod, env-nextjs, Tailwind | `APP_URL`, `NEXT_PUBLIC_APP_URL`       |
| `database-trpc` | `prisma/schema/base.prisma`, `src/server/db.ts`, `src/server/api/trpc.ts`, `src/trpc` | core                                       | Prisma, pg, tRPC, SuperJSON               | `DATABASE_URL`                         |
| `design-system` | `src/components/ui`, `src/components/design-system`, galerie                          | core                                       | Radix, Lucide, CVA, clsx, tailwind-merge  | —                                      |
| `data-table`    | `src/components/data-table.tsx`, `src/lib/table-query.ts`                             | design-system                              | TanStack Table                            | —                                      |
| `email`         | `src/modules/email`, `src/lib/mailer.ts`                                              | core                                       | Resend, React Email                       | `EMAIL_PROVIDER`, variables `RESEND_*` |
| `audit`         | `src/modules/audit`, schéma et routeur Audit                                          | database-trpc                              | Pino                                      | `AUDIT_RETENTION_DAYS`, `LOG_LEVEL`    |
| `auth`          | `src/modules/auth`, `src/auth.ts`, `src/auth-client.ts`, routes `(auth)`, Settings    | database-trpc, design-system, email, audit | Better Auth, passkey, React Hook Form     | `BETTER_AUTH_*`, `AUTH_*`              |
| `organizations` | `src/modules/organizations`, pages Organizations/Invitation                           | auth, email, audit, data-table             | Better Auth                               | limites centralisées en code           |
| `admin`         | `src/modules/admin`, routes `(admin)`, routeurs Admin/User                            | auth, audit, data-table, organizations     | —                                         | `SEED_ADMIN_EMAIL`                     |
| `editor`        | `src/modules/editor`                                                                  | design-system                              | Lexical et plugins officiels              | —                                      |
| `articles`      | `src/modules/articles`, pages privées/publiques Articles                              | auth, editor, data-table                   | sanitize-html                             | —                                      |
| `storage`       | `src/modules/storage`, route fichier, schéma/routeur Storage                          | auth, organizations, articles              | AWS SDK S3, file-type                     | `STORAGE_*`, `S3_*`                    |
| `billing`       | `src/modules/billing`, pages Billing/Entitlements                                     | auth, organizations, audit, admin          | Stripe, plugin Better Auth Stripe         | `BILLING_*`, `STRIPE_*`                |
| `pdf`           | `src/modules/pdf`, route exemple                                                      | core ; Storage/Email optionnels            | Puppeteer Core optionnel                  | `PDF_*`                                |
| `docker`        | `Dockerfile`, `compose.yaml`, CI Docker                                               | core                                       | —                                         | build arg `NEXT_PUBLIC_APP_URL`        |

Les imports partagés autorisés sont le socle UI, `src/config`, `src/lib`, le client tRPC et les types générés Prisma. Un composant client ne doit jamais importer un fichier `server`. Les points d'assemblage transversaux sont `src/auth.ts`, `src/auth-client.ts`, `src/server/api/root.ts`, `src/config/navigation.ts`, `src/env.ts`, le layout applicatif, Prisma, Docker et la CI.

## Auth, Prisma et entrées applicatives

| Module        | Plugins Better Auth  | Modèles / relations principales                                            | Migrations                                             | Routes, API et navigation                                                                 |
| ------------- | -------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| auth          | Admin, 2FA, Passkey  | User, Session, Account, Verification, RateLimit, TwoFactor, Passkey        | baseline, Admin, rate limit, préférences, Auth avancée | `/login`, `/register`, reset, vérification, `/two-factor`, `/app/settings`, `/api/auth/*` |
| organizations | Organization + Teams | Organization, Member, Invitation, Team, TeamMember ; relations User        | Organizations/Teams                                    | `/app/organizations`, invitation, `organization` tRPC, sélecteur navigation               |
| admin         | Admin via Auth       | réutilise User, Organization et AuditLog                                   | aucune propre                                          | `/admin/*`, routeurs `admin` et `user`, navigation Admin                                  |
| audit         | hooks Auth/tRPC      | AuditLog → User                                                            | ajout + protection append-only                         | `/admin/audit-logs`, routeur `audit`                                                      |
| articles      | —                    | Article → User, images → File                                              | baseline + intégration images                          | `/articles`, `/app/articles`, routeur `article`, navigation Articles                      |
| storage       | —                    | File → User, Organization, Article                                         | ajout Storage, durcissement, images Articles           | `/api/files/[id]`, routeur `storage`, target maintenance                                  |
| billing       | Stripe officiel      | Subscription ; ManualEntitlement → User/Organization ; BillingWebhookEvent | ajout Billing + claims webhook                         | pages Billing, Entitlements, webhook Better Auth, routeur `billing`                       |
| editor        | —                    | JSON Lexical canonique ; `fileId` Storage dans le nœud image               | aucune                                                 | composant intégré aux pages Articles                                                      |
| pdf           | —                    | aucun modèle obligatoire                                                   | aucune                                                 | `/api/pdf/example`, target `pdf-runner`                                                   |

Les noms exacts de fichiers, modèles, migrations, tests, scripts, routes et points d'assemblage restent dans le manifeste afin d'éviter une seconde liste divergente dans la documentation.

## Scripts, Docker et tests

| Domaine    | Scripts / targets                                                        | Validation                                                                |
| ---------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Audit      | `audit:purge`                                                            | rétention PostgreSQL et triggers append-only                              |
| Storage    | `storage:verify`, `storage:cleanup`, target `maintenance`, profil Garage | unitaires validation + vrais appels Garage                                |
| PDF        | target `pdf-runner`                                                      | politique SSRF + vraie génération Chromium                                |
| Base       | targets `runner`, `migration`                                            | build standalone, health check, migration additive                        |
| Qualité    | `check`, `analyze:unused`, `test:migrations`, `validate:modules`         | lint, types, format, Vitest, Knip, upgrade SQL, manifestes                |
| Navigateur | `test:e2e`                                                               | santé, thème, Auth avancée/passkey, WCAG A/AA, clavier et viewport 360 px |

La CI teste PostgreSQL 17, Garage isolé, Chromium/PDF, le build Next.js, Playwright sur le build de production et les quatre targets Docker dans un job parallèle. Aucun test ne cible un service de production.

## Configurations de référence

| Profil        | Modules résolus                                                           | Fournisseurs actifs           | Usage                                        |
| ------------- | ------------------------------------------------------------------------- | ----------------------------- | -------------------------------------------- |
| Minimal       | core, design-system, docker                                               | aucun                         | site Next.js public sans base                |
| Full-stack    | Minimal + database-trpc + data-table                                      | PostgreSQL                    | application métier sans Auth                 |
| Authenticated | Full-stack + email + audit + auth                                         | Email désactivable, Auth      | espace privé avec Settings                   |
| Business      | Authenticated + admin + organizations + editor + articles + storage + pdf | S3/Garage, Puppeteer          | application métier avec contenu et documents |
| SaaS          | Authenticated + admin + organizations + billing                           | Stripe                        | produit multi-tenant facturé                 |
| Full          | union Business + SaaS                                                     | Resend, S3, Stripe, Puppeteer | démonstrateur complet                        |

Les profils utilisent l'héritage JSON et des placeholders, jamais des secrets. Le validateur résout les dépendances, refuse une variable appartenant à un module absent et exige toutes les variables d'un fournisseur dès que son sélecteur vaut `resend`, `s3`, `stripe` ou `puppeteer`. Il ne crée aucune copie permanente du dépôt.

## Suppression et extractibilité

La désactivation runtime ne vaut pas extraction : un feature flag masque l'interface mais ne supprime ni import ni relation. Les blocages physiques actuels sont explicitement inventoriés :

1. `src/auth.ts`, le routeur racine, la navigation et plusieurs pages importent statiquement des modules optionnels. Un assembleur devra rendre ces imports et entrées conditionnels à la génération.
2. Prisma multifichiers ne permet pas d'étendre un modèle dans un autre fichier. `User`, `Organization`, `Article` et `File` portent donc des relations croisées Auth/Audit/Organizations/Storage/Billing/Articles. Chaque profil déclare exactement les relations à élaguer dans `pruneCouplings`; le validateur refuse une liste manquante ou obsolète.
3. La migration historique baseline contient Auth et Articles. Elle doit rester intacte pour ce starter. Une future application assemblée devra recevoir un historique initial propre à sa sélection, pas supprimer ou réécrire les migrations d'une application existante.
4. `src/env.ts` décrit aujourd'hui le produit complet. L'assembleur devra générer le schéma d'environnement depuis les propriétaires déclarés dans le manifeste pour que Minimal n'exige ni base ni secret Auth.
5. Les intégrations Editor–Storage–Articles, Auth–Organizations–Billing et PDF–Storage/Email doivent devenir des fragments d'assemblage, sans créer de package partagé ni de couche Repository.

La suppression logique est vérifiée aujourd'hui par la fermeture des dépendances, la propriété des variables et l'élagage déclaré des relations Prisma. La compilation de sous-arbres physiquement supprimés n'est volontairement pas prétendue : elle nécessite précisément le futur moteur d'assemblage, interdit dans cette phase. Les manifestes rendent ce travail déterministe sans développer prématurément le CLI.

Pour retirer un module d'une application déjà créée : désactiver son fournisseur, retirer ses pages/navigation/routeurs et ses points d'assemblage, créer une nouvelle migration additive pour les données concernées, puis exécuter `validate:modules`, `analyze:unused`, `check`, les tests d'intégration et le build. Ne jamais effacer une migration déjà appliquée.
