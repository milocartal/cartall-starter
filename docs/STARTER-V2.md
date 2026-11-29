# Starter V2 — étape 1

Cette branche prépare le futur générateur Create Cart'All App sans introduire de framework propriétaire.

## Contrats de modules
- Base : Next.js, TypeScript, Tailwind, Shadcn, Zod.
- Articles : Prisma, tRPC, auth, Lexical ; schémas et service dans src/modules/articles.
- Auth : Prisma, Better Auth, Resend ; à isoler dans une prochaine étape.
- Email : service serveur uniquement ; ne jamais exposer un envoi arbitraire via tRPC.

## Politique d'accès
Les articles publics sont publiés uniquement. Le dashboard affiche les articles appartenant à la session. Les mutations ne font pas confiance à authorId ni oldStatus du client. Les administrateurs ne disposent pas encore de privilèges spéciaux sur les articles.

## Validation avant fusion
1. Installer les dépendances avec pnpm install --frozen-lockfile.
2. Copier .env.example dans .env et renseigner les secrets (minimum 32 caractères).
3. Exécuter pnpm db:generate, pnpm check et pnpm build.
4. Sur une base de développement, préparer et relire une migration Prisma. Ne pas appliquer de migration destructive en production.
5. Vérifier avec deux utilisateurs distincts : création, modification, suppression, brouillons non publics, aucun email auteur exposé.
6. Vérifier les parcours auth et la révocation des sessions après reset. Si des tokens OAuth ont été chiffrés avec l'ancien hook, prévoir leur migration ou reconnexion avant d'activer des fournisseurs OAuth.

## Suite
Permissions globales Better Auth Admin, organisations et équipes, profils/sessions, React Email, stockage S3, CI/tests, Docker/Coolify, puis extraction des templates et CLI. Aucun de ces chantiers n'est déclaré terminé ici.
