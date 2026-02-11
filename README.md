# Cart'All Starter

Starter **Next.js monolithique** basé sur une architecture inspirée de T3, avec une approche **simple, moderne et production-ready**.

Ce starter sert de **base personnelle** pour mes projets (et pourra évoluer plus tard vers un package public type `create-*`).

---

## ✨ Stack

* **Next.js** (App Router)
* **TypeScript**
* **TailwindCSS**
* **shadcn/ui**
* **tRPC**
* **Prisma**
* **Better Auth**
* **Resend** (emails transactionnels)
* **PostgreSQL**
* **Zod** (validation & env)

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

### Providers externes (prévu)

* GitHub
* Discord

Le modèle est prêt pour :

* comptes OAuth-only (sans mot de passe)
* définition ultérieure d’un mot de passe
* linking de providers depuis une session existante

---

## 👤 Utilisateurs

* `id` généré via `cuid()`
* `email` unique
* `username` **optionnel**, unique si présent

  * utilisé comme identité publique (URLs, affichage)
  * **pas utilisé pour le login par défaut**
* `passwordHash` nullable (OAuth-only possible)
* `emailVerified` pour la vérification

---

## 📧 Emails

* Envoi via **Resend**

Tous les envois passent par un **point d’entrée unique** côté serveur.

---

## 🧱 Structure du projet

```text
À Corriger

src/
  app/
    (auth)/
      layout.tsx
      login/page.tsx
      register/page.tsx
      forgot-password/page.tsx
      reset-password/page.tsx
      verify-email/page.tsx
      verify-email/sent/page.tsx

    (marketing)/
      layout.tsx
      page.tsx

    app/
      layout.tsx
      page.tsx
      settings/
        account/page.tsx
        security/page.tsx

  components/
    ui/                # shadcn
    theme-toggle.tsx

  server/
    auth/
      index.ts
      tokens.ts
      password.ts
    db.ts
    mail/
      index.ts
      templates/
    trpc/
      init.ts
      context.ts
      router.ts
      routers/

  lib/
    env.ts
    utils.ts

prisma/
  schema.prisma
```

---

## 🧬 Base de données

* **PostgreSQL**
* Prisma comme ORM
* IDs en `cuid()`
* Tables principales :

  * `User`
  * `Session`
  * `Account` (providers)
  * `AuthToken` (verify / reset / magic link)

---

## ⚙️ Variables d’environnement

```env
DATABASE_URL=

APP_URL=http://localhost:3000

BETTER_AUTH_SECRET=

RESEND_API_KEY=
EMAIL_FROM=no-reply@example.com
```

Validation via **Zod** (`@t3-oss/env-nextjs`).

---

## 🧪 Scripts utiles

```bash
pnpm dev           # lancer le projet
pnpm build         # build production
pnpm start         # start prod
pnpm lint          # lint
pnpm typecheck     # typecheck
pnpm db:push       # prisma db push
pnpm db:migrate    # migrations
pnpm db:studio     # prisma studio
```

---

## 🛡️ Sécurité (par défaut)

* Tokens sensibles **jamais stockés en clair**
* Expiration des tokens :

  * verify email : 24h
  * reset / set password : 30–60 min
* Réponses neutres sur forgot password
* Invalidation des sessions après reset password
* Linking OAuth autorisé uniquement depuis une session existante

---

## 🚧 Roadmap (starter)

* [ ] Magic link
* [ ] 2FA (TOTP)
* [ ] Rate limiting global
* [ ] CLI type `create-cartall-app`
* [ ] Version publique du starter

---

## 📌 Notes

Ce starter est **opinionated** :

* email comme identifiant principal
* username optionnel
* auth complète dès le départ
* monolithe assumé

Il est pensé pour être :

* simple à comprendre
* agréable à maintenir
* facile à faire évoluer
