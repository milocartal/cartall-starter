# 🛡️ Système de Permissions

Ce document explique comment fonctionne le système de permissions basé sur AccessControl et comment l'étendre.

## Architecture actuelle

Le starter inclut un système de permissions simple avec 3 rôles par défaut :

### Rôles disponibles

1. **anonyme** (non authentifié)
   - Peut lire les articles publiés

2. **user** (utilisateur authentifié)
   - Hérite des permissions anonyme
   - Peut gérer ses propres articles (CRUD)
   - Peut gérer son profil (lecture et mise à jour)

3. **admin** (administrateur)
   - Hérite des permissions user
   - Peut gérer tous les articles (CRUD)
   - Peut gérer tous les utilisateurs
   - Peut gérer tous les profils

### Ressources protégées

- `article` : articles du blog
- `user` : utilisateurs de l'application
- `userProfile` : profils utilisateurs

---

## Utilisation dans le code

### Dans un router tRPC

```typescript
import { ensurePermission } from "@/utils/accesscontrol";

export const articleRouter = createTRPCRouter({
  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Vérifie que l'utilisateur a la permission de supprimer
      ensurePermission(ctx.session, "delete", "article");
      
      // Si OK, on continue
      return await ctx.db.article.delete({
        where: { id: input.id }
      });
    })
});
```

### Vérification de permission sans erreur

```typescript
import { can } from "@/utils/accesscontrol";

const session = await getSession();
const permission = can(session);

if (permission.updateAny("article").granted) {
  // L'utilisateur peut modifier n'importe quel article
}

if (permission.updateOwn("article").granted) {
  // L'utilisateur peut modifier ses propres articles
}
```

---

## Ajouter un système de rôles en base de données

Par défaut, tous les utilisateurs authentifiés ont le rôle `user`. Pour implémenter un vrai système de rôles :

### 1. Modifier le schéma Prisma

Ajoutez un champ `role` au modèle `User` :

```prisma
model User {
  id            String    @id @default(cuid())
  name          String
  email         String    @unique
  emailVerified Boolean   @default(false)
  image         String?
  
  // ⬇️ Nouveau champ
  role          String    @default("user") // "user" | "admin"
  
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  sessions      Session[]
  accounts      Account[]
  articles      Article[]

  @@map("user")
}
```

Puis créez et appliquez la migration :

```bash
npx prisma migrate dev --name add-user-role
```

### 2. Mettre à jour la fonction `can()`

Modifiez `src/utils/accesscontrol.ts` :

```typescript
export function can(session: Session | null): Query {
  // Utilisateur non authentifié
  if (!session) {
    return ac.can("anonyme");
  }

  // ⬇️ Récupérer le rôle depuis la session
  const role = session.user.role ?? "user";
  
  return ac.can(role);
}
```

### 3. Inclure le rôle dans la session

Modifiez `src/auth.ts` pour inclure le rôle dans la session Better Auth si nécessaire, ou récupérez-le directement depuis la base de données dans les routers.

### 4. Créer un router d'administration

```typescript
// src/server/api/routers/admin.ts
export const adminRouter = createTRPCRouter({
  promoteToAdmin: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      // Vérifie que l'utilisateur actuel est admin
      ensurePermission(ctx.session, "update", "user");
      
      return await ctx.db.user.update({
        where: { id: input.userId },
        data: { role: "admin" }
      });
    }),

  demoteToUser: protectedProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      ensurePermission(ctx.session, "update", "user");
      
      return await ctx.db.user.update({
        where: { id: input.userId },
        data: { role: "user" }
      });
    })
});
```

---

## Ajouter de nouvelles ressources

Pour protéger une nouvelle ressource (ex: `comment`) :

### 1. Ajouter la ressource

Dans `src/utils/accesscontrol.ts` :

```typescript
const resources = {
  article: "article",
  user: "user",
  userProfile: "userProfile",
  comment: "comment" // ⬅️ Nouvelle ressource
} as const;
```

### 2. Définir les permissions

```typescript
ac.grant("anonyme")
  .readAny([resources.article, resources.comment]); // Peut lire les commentaires

ac.grant("user")
  .extend("anonyme")
  .createOwn([resources.article, resources.comment]) // Peut créer ses commentaires
  .readOwn([resources.article, resources.comment])
  .updateOwn([resources.article, resources.comment])
  .deleteOwn([resources.article, resources.comment])
  .readOwn([resources.userProfile])
  .updateOwn([resources.userProfile]);

ac.grant("admin")
  .extend("user")
  .readAny([resources.article, resources.user, resources.userProfile, resources.comment])
  .createAny([resources.article, resources.comment])
  .updateAny([resources.article, resources.user, resources.userProfile, resources.comment])
  .deleteAny([resources.article, resources.user, resources.comment]);
```

### 3. Utiliser dans les routers

```typescript
export const commentRouter = createTRPCRouter({
  create: protectedProcedure
    .input(z.object({ 
      content: z.string(),
      articleId: z.string() 
    }))
    .mutation(async ({ ctx, input }) => {
      ensurePermission(ctx.session, "create", "comment", "own");
      
      return await ctx.db.comment.create({
        data: {
          content: input.content,
          articleId: input.articleId,
          authorId: ctx.session.user.id
        }
      });
    })
});
```

---

## Permissions avancées

### Own vs Any

AccessControl distingue les permissions sur ses propres ressources (`Own`) et sur toutes les ressources (`Any`) :

```typescript
// Peut modifier ses propres articles
permission.updateOwn("article").granted

// Peut modifier n'importe quel article
permission.updateAny("article").granted
```

Utilisez le paramètre `ownership` dans `ensurePermission` :

```typescript
// Vérifie la permission "own"
ensurePermission(ctx.session, "update", "article", "own");

// Vérifie la permission "any" (par défaut)
ensurePermission(ctx.session, "update", "article", "any");
```

### Filtrage des attributs

AccessControl permet de filtrer les champs retournés :

```typescript
const permission = can(session).readAny("user");

if (permission.granted) {
  // Récupérer uniquement les attributs autorisés
  const filteredUser = permission.filter(user);
}
```

Pour l'implémenter, définissez les attributs dans les grants :

```typescript
ac.grant("user")
  .readOwn("userProfile", ["id", "name", "email", "image"]);

ac.grant("admin")
  .readAny("userProfile", ["*"]); // Tous les champs
```

---

## Pages protégées

Pour protéger une page entière :

```tsx
// app/admin/page.tsx
import { getSession } from "@/auth";
import { redirect } from "next/navigation";
import { can } from "@/utils/accesscontrol";

export default async function AdminPage() {
  const session = await getSession();
  
  // Vérifier la permission
  const permission = can(session).readAny("user");
  
  if (!permission.granted) {
    redirect("/forbidden");
  }
  
  return (
    <div>
      <h1>Administration</h1>
      {/* Contenu protégé */}
    </div>
  );
}
```

---

## Ressources

- [Documentation AccessControl](https://onury.io/accesscontrol/)
- [Exemples de patterns](https://github.com/onury/accesscontrol/tree/master/test)
