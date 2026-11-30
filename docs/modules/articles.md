# Module Articles

Module métier de démonstration dépendant de Prisma, tRPC, Better Auth, Zod et du module Editor. Les composants, contrats partagés et service sont regroupés dans `src/modules/articles`; le routeur d'adaptation reste dans `src/server/api/routers/article.ts`. Le modèle est isolé dans `prisma/schema/articles.prisma`.

Les lectures publiques filtrent `PUBLISHED`. Les lectures privées et mutations utilisent l'utilisateur de session. Un administrateur global peut explicitement modifier ou supprimer n'importe quel article ; aucun rôle d'organisation n'accorde ce droit. Les entrées bornent titres et contenus, valident le JSON et assainissent le HTML. Aucun `authorId` ni ancien statut n'est accepté du client.

Suppression future : retirer routes/pages et composants Articles, le routeur racine, le modèle et la relation Prisma via une migration relue, puis supprimer les tests du module.
