# Base de données

Prisma 7 utilise PostgreSQL via `@prisma/adapter-pg`. Le client est généré dans `src/generated/prisma` et n'est jamais modifié manuellement. Le schéma natif multifichiers se trouve dans `prisma/schema` : Auth, Audit, Articles et Organizations possèdent chacun leur fichier, tandis que `base.prisma` contient le générateur et la datasource.

Le schéma ajoute les champs requis par Better Auth Admin et une unicité `(providerId, accountId)`. Avant migration, rechercher les doublons avec :

```sql
SELECT "providerId", "accountId", count(*)
FROM account
GROUP BY 1, 2
HAVING count(*) > 1;
```

Générer une migration en développement avec `pnpm db:migrate`, la relire, la tester sur une copie isolée, puis utiliser `pnpm db:deploy` pendant une étape de release. La migration Organizations/Teams est additive : elle ajoute les champs de session actifs et les cinq tables Better Auth sans supprimer de donnée existante.

Pour une base existante créée avant Prisma Migrate, vérifier qu'elle correspond au schéma de la migration `baseline`, sauvegarder, puis marquer uniquement cette migration comme appliquée avec `pnpm exec prisma migrate resolve --applied 20261129000000_baseline`. Exécuter ensuite `pnpm db:deploy` pour appliquer toutes les migrations suivantes. Ne jamais marquer une migration comme appliquée avant que ses colonnes, tables et index existent réellement.
