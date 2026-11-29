# Base de données

Prisma 7 utilise PostgreSQL via `@prisma/adapter-pg`. Le client est généré dans `src/generated/prisma` et n'est jamais modifié manuellement.

Le schéma ajoute les champs requis par Better Auth Admin et une unicité `(providerId, accountId)`. Avant migration, rechercher les doublons avec :

```sql
SELECT "providerId", "accountId", count(*)
FROM account
GROUP BY 1, 2
HAVING count(*) > 1;
```

Générer une migration en développement avec `pnpm db:migrate`, la relire, la tester sur une copie isolée, puis utiliser `pnpm db:deploy` pendant une étape de release. La conversion multifichier est planifiée mais différée afin de ne pas mêler réorganisation et première migration Auth.

Pour une base existante créée avant Prisma Migrate, vérifier qu'elle correspond au schéma de la migration `baseline`, sauvegarder, puis marquer uniquement cette migration comme appliquée avec `pnpm exec prisma migrate resolve --applied 20261129000000_baseline`. Exécuter ensuite `pnpm db:deploy` pour appliquer la migration Admin. Ne jamais marquer la migration Admin comme appliquée avant que ses colonnes et son index existent réellement.
