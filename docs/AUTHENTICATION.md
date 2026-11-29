# Authentification

Better Auth 1.7 utilise l'adapter Prisma. Email/mot de passe est actif avec 12 caractères minimum, reset et révocation des sessions. La vérification d'email et le changement d'adresse sont activés seulement avec `EMAIL_PROVIDER=resend` correctement configuré.

`AUTH_REGISTRATION=public` autorise l'inscription. `disabled` et `invitation` la bloquent ; le workflow d'invitation reste à implémenter.

Le plugin Admin ajoute `role`, `banned`, `banReason`, `banExpires` et `impersonatedBy`. Pour le premier admin, créer et vérifier un compte, définir `SEED_ADMIN_EMAIL`, puis lancer `pnpm db:seed`.

L'espace `/admin` permet de rechercher les utilisateurs, gérer leur rôle global, bannir/débannir et révoquer leurs sessions. Ces actions passent par les API natives Better Auth et écrivent un journal Audit.
