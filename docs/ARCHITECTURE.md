# Architecture

Le projet est un monolithe Next.js orienté fonctionnalités. `src/app` route les requêtes et assemble les pages ; `src/modules` porte schémas, permissions et services métier ; `src/server` contient l'infrastructure partagée. Le client Prisma généré est isolé dans `src/generated`.

Chaque module sépare explicitement ses composants client (`components`), ses contrats partagés (`schemas.ts`, `types.ts`) et son infrastructure serveur (`server`, protégée par `server-only`). Les routes Next.js et les routeurs tRPC sont des adaptateurs minces : ils assemblent les modules sans y réimplémenter les règles métier. Les primitives réutilisables sans connaissance métier restent dans `src/components`.

Le schéma Prisma natif multifichiers se trouve dans `prisma/schema` : `base.prisma` porte le générateur et la datasource, puis un fichier décrit chaque domaine. Cette organisation n'altère ni les noms de tables ni l'historique dans `prisma/migrations`.

Les données multi-tenant portent toujours un `organizationId` explicite. `organizationProcedure` exige cet identifiant et charge l'appartenance depuis PostgreSQL avant d'exécuter un routeur tRPC. Les mutations Organizations et Teams passent par le plugin natif Better Auth, qui applique ensuite les permissions owner/admin/member. L'organisation active de la session sert à l'ergonomie du sélecteur, jamais comme unique frontière de sécurité dans les routes métier.

Le socle obligatoire reste indépendant des modules optionnels. Les intégrations Email, Storage, Billing et PDF doivent valider leur configuration au moment où elles sont activées, pas empêcher un build lorsqu'elles sont désactivées.

Les frontières serveur sont explicites avec `server-only`. Aucun module client ne doit importer `src/auth.ts`, le client Prisma, un service externe ou une variable non préfixée `NEXT_PUBLIC_`.
