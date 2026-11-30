# DataTable

`src/components/data-table.tsx` fournit les briques TanStack Table de bas niveau et un composant `DataTable` générique. Il prend en charge les données client ou serveur, recherche, tri, filtres, pagination, visibilité des colonnes, sélection, actions de barre et actions groupées, états vides/chargement, ainsi qu'un export CSV des lignes chargées ou sélectionnées.

## État URL et préférences

En mode serveur, `syncUrl` synchronise `page`, `pageSize`, `search`, `sort`, `order` et les filtres déclarés avec `URLSearchParams`. Les pages valident toutes les valeurs avec une allowlist avant de les transmettre à Prisma ; aucun nom de colonne brut n'atteint `orderBy`. `preferenceKey` persiste uniquement la visibilité des colonnes et la taille de page dans `localStorage`. Aucune donnée métier n'y est stockée.

`nuqs` a été évalué. Il n'est pas ajouté à ce stade : les paramètres partagés sont peu nombreux, `URLSearchParams` et les helpers typés `src/lib/table-query.ts` couvrent le besoin sans nouvelle dépendance client. Cette décision peut être revue si plusieurs tables gagnent des parsers composites ou des transitions optimistes complexes.

## Intégrations

- Utilisateurs, organisations et audits utilisent une pagination/recherche/tri serveur.
- Articles personnels utilisent également une pagination serveur et un filtre de statut.
- Le dashboard Articles emploie des agrégats SQL et limite l'activité récente à cinq lignes ; il ne charge plus toute la collection.
- L'export CSV porte sur les lignes actuellement chargées, ou les lignes sélectionnées. Un export exhaustif devra être une tâche serveur asynchrone si les volumes l'exigent.

Les colonnes et actions spécifiques restent dans le module consommateur (`modules/admin` ou `modules/articles`). La DataTable ne connaît ni Prisma, ni tRPC, ni les permissions métier.
