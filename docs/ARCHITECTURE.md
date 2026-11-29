# Architecture

Le projet est un monolithe Next.js orienté fonctionnalités. `src/app` route les requêtes et assemble les pages ; `src/modules` porte schémas, permissions et services métier ; `src/server` contient l'infrastructure partagée. Le client Prisma généré est isolé dans `src/generated`.

Le socle obligatoire reste indépendant des modules optionnels. Les intégrations Email, Storage, Billing et PDF doivent valider leur configuration au moment où elles sont activées, pas empêcher un build lorsqu'elles sont désactivées.

Les frontières serveur sont explicites avec `server-only`. Aucun module client ne doit importer `src/auth.ts`, le client Prisma, un service externe ou une variable non préfixée `NEXT_PUBLIC_`.
