# Cart'All Starter

Starter **Next.js monolithique** basé sur une architecture inspirée de T3, avec une approche **simple, moderne et production-ready**.

Ce starter sert de **base personnelle** pour mes projets (et pourra évoluer plus tard vers un package public type `create-*`).

---

## ✨ Stack

### Framework & Runtime
* **Next.js 16.1.6** (App Router) avec React 19.2.3
* **TypeScript 5**
* **Node.js** avec pnpm comme gestionnaire de paquets

### UI & Styling
* **TailwindCSS v4** (@tailwindcss/postcss)
* **shadcn/ui** avec composants Radix UI
* **next-themes** (gestion du dark mode)
* **Lucide React** (icônes)
* **Sonner** (notifications toast)
* **class-variance-authority** & **tailwind-merge** (gestion des variants)

### Backend & API
* **tRPC v11** (API type-safe)
* **TanStack Query v5** (gestion du cache et des requêtes)
* **SuperJSON** (sérialisation)

### Base de données
* **PostgreSQL**
* **Prisma v7** (ORM avec adapter PostgreSQL)
* **pg** (driver PostgreSQL)

### Authentification
* **Better Auth v1.4.18**
* **Argon2** (hashing des mots de passe)
* Vérification d'email obligatoire
* Tokens chiffrés en base

### Validation & Env
* **Zod v4** (validation de schémas)
* **@t3-oss/env-nextjs** (validation des variables d'environnement)

### Emails
* **Resend** (emails transactionnels)

### Éditeur de contenu
* **Lexical v0.40** (éditeur de texte riche)
* Support Markdown, HTML, JSON
* **sanitize-html** (nettoyage du HTML)

### Formulaires & Tables
* **React Hook Form** avec **@hookform/resolvers**
* **TanStack Table v8** (tableaux de données avancés)

### Permissions
* **AccessControl** (gestion des rôles et permissions)

### Outils de développement
* **ESLint** avec eslint-config-next
* **Prettier** (via TailwindCSS)
* **tsx** (exécution TypeScript)
* **dotenv** (variables d'environnement)

---

## 🎯 Objectifs du starter

* Architecture **monolithique claire**
* Auth complète **prête à l’emploi**
* Pages d’auth toujours utiles (login, reset, verify, etc.)
* Excellente DX (type-safe partout)
* Facile à **copier / adapter / faire évoluer**
* Pas de sur-abstraction, pas de magie inutile

---

## 🔐 Authentification

L’auth est gérée par **Better Auth**, avec une logique hybride :

### Inclus par défaut

* Email + mot de passe
* Sessions
* Vérification d’email (requise)
* Reset / forgot password
* Pages d’auth complètes

### Pages d’auth incluses

* `/login`
* `/register`
* `/forgot-password`
* `/reset-password`
* `/verify-email`
* `/verify-email/sent`

### Architecture

* **Better Auth** gère :

  * la création de compte
  * les sessions
  * l’envoi des emails de vérification
* Les routes suivantes sont **maison** :

  * vérification du token (`/verify-email`)
  * reset / set password (`/reset-password`)
* Les tokens sont stockés **hashés en base** (sécurité)

### Providers externes

Le modèle est prêt pour ajouter des providers OAuth :

* GitHub
* Discord
* Google
* Etc.

**Configuration nécessaire :**
1. Installer le plugin Better Auth correspondant
2. Ajouter les variables d'environnement (CLIENT_ID, CLIENT_SECRET)
3. Configurer le provider dans `src/auth.ts`

**Fonctionnalités supportées :**
* Comptes OAuth-only (sans mot de passe)
* Account linking (lier plusieurs providers à un même compte)
* Définition ultérieure d'un mot de passe

---

## 🚀 API type-safe avec tRPC

Le starter utilise **tRPC v11** pour une API entièrement type-safe entre client et serveur.

### Architecture

* **Configuration** : `src/server/api/trpc.ts`
  * Contexte incluant la session utilisateur
  * Middleware de protection (requiert authentification)
  
* **Root Router** : `src/server/api/root.ts`
  * Agrège tous les routers de l'application
  
* **Routers** : `src/server/api/routers/`
  * `article.ts` : CRUD articles
  * `user.ts` : gestion des utilisateurs
  * `mail.ts` : envoi d'emails

### Utilisation côté client

```typescript
// Hook tRPC avec TanStack Query
const { data, isLoading } = trpc.article.list.useQuery();

// Mutation type-safe
const createArticle = trpc.article.create.useMutation();
```

### Avantages

* **Type-safety** de bout en bout
* **Autocomplétion** dans l'éditeur
* **Validation** avec Zod
* **Cache** intelligent via TanStack Query
* **Serialization** automatique avec SuperJSON (dates, Maps, etc.)

---

## 🔒 Permissions avec AccessControl

Le starter inclut un système de gestion des permissions basé sur **AccessControl** :

* **Configuration** : `src/utils/accesscontrol.ts`
* **3 rôles par défaut** : `anonyme`, `user`, `admin`
* **3 ressources** : `article`, `user`, `userProfile`
* Vérifications granulaires (create, read, update, delete)
* Support Own vs Any (ses propres ressources vs toutes)
* Intégrable dans les middleware tRPC

**Exemple d'utilisation :**
```typescript
// Dans un router tRPC
ensurePermission(ctx.session, "delete", "article");
```

**Documentation complète** : [docs/PERMISSIONS.md](docs/PERMISSIONS.md)
- Comment ajouter un système de rôles en base de données
- Comment créer de nouvelles ressources
- Permissions avancées et filtrage d'attributs
- Protection de pages entières

---

## 👤 Utilisateurs

Le modèle User utilise le schéma Better Auth standard :

* `id` généré via `cuid()`
* `name` : nom d'affichage de l'utilisateur
* `email` unique
* `emailVerified` : boolean pour la vérification d'email
* `image` : URL de l'avatar (nullable)
* `createdAt` / `updatedAt`

**Points importants :**
* L'email est utilisé comme identifiant de connexion
* La vérification de l'email est obligatoire avant de pouvoir se connecter
* Support des comptes OAuth (GitHub, Discord, etc.) via le modèle `Account`
* Les mots de passe sont stockés dans le modèle `Account` (hashés avec Argon2)

---

## 📧 Emails

* Envoi via **Resend** v6
* Service centralisé dans `src/lib/mailer.ts`
* Support des templates HTML personnalisés
* Gestion automatique des erreurs et logging
* Variables d'environnement : `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `RESEND_FROM_NAME`

**Emails inclus :**
* Vérification d'email (inscription)
* Réinitialisation de mot de passe
* Notifications personnalisables

---

## ✍️ Gestion de contenu (Lexical)

Le starter inclut un éditeur de texte riche complet basé sur **Lexical v0.40** :

### Fonctionnalités

* **Éditeur WYSIWYG** avec toolbar personnalisable
* Support du **Markdown** (shortcuts inclus)
* Export multi-format : **JSON** (état Lexical), **HTML**, **Texte brut**
* Nœuds supportés :
  * Headings (H1-H6)
  * Listes (ordonnées & non-ordonnées)
  * Liens
  * Code blocks
  * Quotes
  * Rich text (gras, italique, etc.)

### Composants

* `src/components/lexical/editor.tsx` : composant principal
* `src/components/lexical/toolbar.tsx` : barre d'outils
* Configuration personnalisée avec theme Tailwind

### Utilisation dans le modèle Article

Le modèle `Article` stocke le contenu dans 3 formats :
* `bodyJson` : état Lexical sérialisé (source de vérité)
* `bodyHtml` : version HTML (pour l'affichage)
* `bodyTxt` : version texte brut (pour la recherche)

**Sécurité** : le HTML est nettoyé avec `sanitize-html` avant affichage.

---

## 🧱 Structure du projet

```text
src/
  # Configuration de l'authentification
  auth.ts                      # Configuration Better Auth (serveur)
  auth-client.ts               # Client Better Auth (côté client)
  env.js                       # Validation des variables d'environnement

  app/
    # Routes d'authentification (publiques)
    (auth)/
      login/page.tsx
      register/page.tsx
      logout/page.tsx
      forgot-password/page.tsx
      reset-password/[token]/page.tsx
      verify-email/[token]/page.tsx

    # Zone protégée de l'application
    app/
      layout.tsx               # Layout de la zone protégée
      page.tsx                 # Dashboard
      articles/
        page.tsx               # Liste des articles (datatable)
        [slug]/page.tsx        # Détail d'un article
        new/page.tsx           # Création d'article

    # Routes API
    api/
      auth/[...all]/route.ts   # Routes Better Auth
      trpc/[trpc]/route.ts     # Routes tRPC

    # Pages globales
    layout.tsx                 # Layout principal
    page.tsx                   # Page d'accueil
    globals.css                # Styles globaux
    error.tsx                  # Gestion des erreurs
    not-found.tsx
    forbidden.tsx
    unauthorized.tsx
    global-error.tsx

  components/
    ui/                        # Composants shadcn/ui (Radix UI + Tailwind)
      button.tsx, input.tsx, dialog.tsx, etc.
    
    auth/                      # Composants d'authentification
      login.tsx, register.tsx, forgot-password.tsx, etc.
    
    article/                   # Composants métier pour les articles
      create.tsx               # Formulaire de création
      update.tsx               # Formulaire de modification
      display.tsx              # Affichage d'un article
      datatable.tsx            # Tableau de données
    
    lexical/                   # Éditeur de texte riche Lexical
      editor.tsx
      toolbar.tsx
    
    navigation/                # Composants de navigation
      header/
        header.tsx
        public-header.tsx
      sidebar/
      footer.tsx
    
    codeblock.tsx              # Affichage de code
    data-table.tsx             # Composant générique de tableau
    image.tsx                  # Composant d'image optimisée

  server/
    db.ts                      # Client Prisma singleton
    
    api/
      root.ts                  # Root router tRPC
      trpc.ts                  # Configuration du contexte et middleware tRPC
      routers/
        article.ts             # Routes tRPC pour les articles
        user.ts                # Routes tRPC pour les utilisateurs
        mail.ts                # Routes tRPC pour les emails

  trpc/
    query-client.ts            # Configuration TanStack Query
    react.tsx                  # Hooks tRPC côté client
    server.ts                  # Client tRPC côté serveur

  lib/
    mailer.ts                  # Service d'envoi d'emails (Resend)
    utils.ts                   # Utilitaires généraux (cn, encryptToken, etc.)
    models/
      Article.ts               # Modèle métier Article

  hooks/
    use-mobile.ts              # Hook pour détecter les appareils mobiles

  utils/
    accesscontrol.ts           # Configuration des rôles et permissions

  generated/
    prisma/                    # Client Prisma généré

prisma/
  schema.prisma                # Schéma de base de données
  seed.js                      # Script de seed

public/                        # Assets statiques
```

---

## 🧬 Base de données

* **PostgreSQL**
* **Prisma v7** comme ORM avec adapter PostgreSQL
* IDs en `cuid()`
* Client généré dans `src/generated/prisma/`

### Tables principales

#### Authentification (Better Auth)

* **User** : utilisateurs de l'application
  * `id`, `name`, `email`, `emailVerified`, `image`
  * Relations : `sessions`, `accounts`, `articles`
  
* **Session** : sessions actives
  * `token` (unique), `expiresAt`, `ipAddress`, `userAgent`
  * Relation : `user`
  
* **Account** : méthodes d'authentification liées à un utilisateur
  * `providerId`, `accountId`, `password` (nullable)
  * `accessToken`, `refreshToken` (chiffrés avec encryptToken)
  * Relation : `user`
  
* **Verification** : tokens de vérification (email, reset password)
  * `identifier`, `value`, `expiresAt`

#### Modèles métier

* **Article** : système de gestion de contenu avec éditeur Lexical
  * `id`, `title`, `slug` (unique)
  * `status` : `DRAFT | PUBLISHED | HIDDEN | ARCHIVED`
  * `bodyTxt`, `bodyHtml`, `bodyJson` (3 formats pour Lexical)
  * `publishedAt`, `createdAt`, `updatedAt`
  * Relation : `author` → `User`

**Note :** Le schéma inclut un exemple complet de CRUD avec articles, utilisable comme template pour d'autres modèles.

---

## ⚙️ Variables d’environnement

```env
# Base de données
DATABASE_URL=postgresql://user:password@localhost:5432/dbname

# Application
APP_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development

# Better Auth
BETTER_AUTH_SECRET=your-secret-key-here
BETTER_AUTH_URL=http://localhost:3000

# Resend (emails)
RESEND_API_KEY=re_xxxxxxxxxxxxx
RESEND_FROM_EMAIL=no-reply@example.com
RESEND_FROM_NAME=Your Company Name
```

**Validation via Zod** : Toutes les variables sont validées au démarrage via `@t3-oss/env-nextjs` dans `src/env.js`.

**Variables requises :**
* `DATABASE_URL` : connexion PostgreSQL
* `BETTER_AUTH_SECRET` : secret pour signer les tokens
* `RESEND_API_KEY` : clé API Resend
* `RESEND_FROM_EMAIL` : email expéditeur

**Variables optionnelles :**
* `RESEND_FROM_NAME` : nom de l'expéditeur (défaut: "Your Company Name")
* `BETTER_AUTH_URL` / `APP_URL` : URL de l'application (défaut: http://localhost:3000)

---

## 🧪 Scripts utiles

```bash
# Développement
pnpm dev           # Lancer le serveur de développement (localhost:3000)

# Build & Production
pnpm build         # Build l'application pour la production
pnpm start         # Démarrer le serveur de production

# Code Quality
pnpm lint          # Linter le code avec ESLint

# Base de données (Prisma)
pnpm db:generate   # Générer le client Prisma
pnpm db:push       # Push le schéma vers la DB (dev)
pnpm db:migrate    # Créer et appliquer une migration
pnpm db:studio     # Ouvrir Prisma Studio (interface visuelle)
pnpm db:seed       # Exécuter le script de seed

# Better Auth
pnpm auth:generate # Générer les types Better Auth
```

**Note** : Certains scripts Prisma peuvent ne pas être présents dans package.json mais sont disponibles via `npx prisma [command]`.

---

## 🛡️ Sécurité

### Authentification & Sessions

* **Hashing des mots de passe** avec Argon2 (algorithme recommandé)
* **Sessions sécurisées** gérées par Better Auth
* **Vérification d'email obligatoire** avant connexion
* **Account linking** sécurisé (uniquement depuis une session existante)

### Tokens & Chiffrement

* **Chiffrement AES-256-GCM** pour les tokens OAuth (accessToken, refreshToken)
  * Fonction : `encryptToken()` / `decryptToken()` dans `src/lib/utils.ts`
  * Clé de chiffrement dérivée de `BETTER_AUTH_SECRET`
* **Tokens de vérification** stockés de manière sécurisée
* **Expiration automatique** des tokens :
  * Verify email : ~24h (configuration Better Auth)
  * Reset password : ~1h (configuration Better Auth)

### Sanitisation du contenu

* **Nettoyage HTML** via `sanitize-html`
  * Tags autorisés : p, br, strong, em, u, s, blockquote, code, pre, ul, ol, li, h1-h6, a, img, hr, span
  * Attributs restreints et validés
  * Protection contre XSS
* **Transformation automatique** des liens externes (noopener, noreferrer, nofollow)

### Bonnes pratiques

* **Réponses neutres** sur forgot password (ne révèle pas si l'email existe)
* **Rate limiting** recommandé (à implémenter selon vos besoins)
* **HTTPS obligatoire** en production
* **Variables d'environnement** validées au démarrage (Zod)
* **Invalidation des sessions** après changement de mot de passe

---

## � Fonctionnalités incluses

### Système d'authentification complet

* ✅ Inscription / Connexion avec email + mot de passe
* ✅ Vérification d'email obligatoire
* ✅ Forgot password / Reset password
* ✅ Change email avec confirmation
* ✅ Sessions persistantes
* ✅ Pages d'auth stylisées et responsive
* ⏳ OAuth providers (préparé, à configurer)

### Gestion de contenu (Articles)

Le starter inclut un **système CRUD complet** pour les articles, utilisable comme template :

* ✅ Création d'articles avec éditeur Lexical
* ✅ Mise à jour et suppression
* ✅ Gestion des statuts (Draft, Published, Hidden, Archived)
* ✅ Système de slugs automatiques
* ✅ DataTable avec TanStack Table (tri, filtres, pagination)
* ✅ Export multi-format (JSON, HTML, texte)
* ✅ Affichage public des articles

**Composants réutilisables :**
* `components/article/create.tsx` : formulaire de création
* `components/article/update.tsx` : formulaire d'édition
* `components/article/display.tsx` : affichage article
* `components/article/datatable.tsx` : tableau de gestion

### UI/UX

* ✅ Dark mode (next-themes)
* ✅ Composants shadcn/ui pré-installés
* ✅ Notifications toast (Sonner)
* ✅ Responsive design
* ✅ Navigation avec header/sidebar
* ✅ Pages d'erreur personnalisées (404, 403, 401, 500)

### API & Backend

* ✅ tRPC configuré avec routers exemples
* ✅ Prisma avec modèles de base
* ✅ Service d'envoi d'emails (Resend)
* ✅ Système de permissions (AccessControl)
* ✅ Validation Zod sur toutes les entrées

---

## 🚧 Roadmap

### Authentification
* [ ] OAuth providers (GitHub, Discord, Google)
* [ ] Magic link
* [ ] 2FA / TOTP
* [ ] Passkeys (WebAuthn)

### Performance & Sécurité
* [ ] Rate limiting global (Upstash, Redis)
* [ ] CAPTCHA sur formulaires critiques
* [ ] Monitoring des erreurs (Sentry)
* [ ] Analytics (Vercel Analytics, Posthog)

### DevOps & Tooling
* [ ] Tests (Vitest, Playwright)
* [ ] CI/CD (GitHub Actions)
* [ ] Docker / Docker Compose
* [ ] CLI type `create-cartall-app`

### Features
* [ ] Système de rôles avancé (admin, editor, viewer)
* [ ] Upload de fichiers (images, documents)
* [ ] Search / Filtres avancés
* [ ] Internationalisation (i18n)

### Documentation
* [ ] Documentation complète (Mintlify, Docusaurus)
* [ ] Vidéos tutoriels
* [ ] Version publique du starter

---

## 📌 Notes

Ce starter est **opinionated** et reflète mes choix personnels :

### Philosophie

* **Monolithe assumé** : tout dans une seule app Next.js
* **Type-safety partout** : TypeScript strict + tRPC + Zod
* **Moins de magie** : code explicite et compréhensible
* **Production-ready** : sécurité et bonnes pratiques dès le départ

### Choix techniques

* **Email comme identifiant** : simple, universel
* **Better Auth** : moderne, flexible, bien maintenu
* **Prisma** : excellent DX, migrations solides
* **tRPC** : type-safety sans compromis
* **shadcn/ui** : composants copiables, personnalisables
* **Lexical** : éditeur moderne et extensible

### Utilisation recommandée

Ce starter est conçu pour :
* 🎯 Prototypes rapides
* 🚀 MVPs et petits produits
* 📚 Projets personnels
* 🏢 Applications internes

Il peut évoluer vers des architectures plus complexes si nécessaire (micro-services, turborepo, etc.).

---

## 🤝 Contribution

Ce projet est actuellement **personnel** mais sera peut-être ouvert aux contributions à l'avenir.

Pour toute suggestion ou bug, n'hésitez pas à ouvrir une issue.

---

## 📄 Licence

Ce projet est sous licence MIT. Voir le fichier [LICENSE](LICENSE) pour plus de détails.

Vous êtes libre de :
- ✅ Utiliser ce code pour vos projets personnels et commerciaux
- ✅ Modifier et adapter le code selon vos besoins
- ✅ Distribuer des copies du code
- ✅ Sublicencier et vendre des copies

Sans garantie d'aucune sorte.
