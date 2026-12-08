# Authentification

Better Auth 1.7 utilise l'adapter Prisma. Email/mot de passe est actif avec 12 caractères minimum, reset et révocation des sessions. La vérification d'email et le changement d'adresse sont activés seulement avec `EMAIL_PROVIDER=resend` correctement configuré.

`AUTH_REGISTRATION=public` autorise l'inscription, `disabled` la désactive et `invitation` exige l'en-tête lié à une invitation Better Auth en attente, non expirée et destinée au même email. Le lien reçu conduit à la connexion ou à la création du compte, puis à l'acceptation native de l'invitation.

`AUTH_TWO_FACTOR_ENABLED=true` et `AUTH_PASSKEY_ENABLED=true` activent séparément les facteurs avancés. Les plugins client restent typés, mais aucune interface ni route serveur n'est exposée lorsque le flag serveur correspondant est désactivé. Les fournisseurs OAuth GitHub et Google apparaissent uniquement si leurs deux credentials serveur sont définis.

Le plugin Admin ajoute `role`, `banned`, `banReason`, `banExpires` et `impersonatedBy`. Pour le premier admin, créer et vérifier un compte, définir `SEED_ADMIN_EMAIL`, puis lancer `pnpm db:seed`.

L'espace `/admin` permet de rechercher les utilisateurs, gérer leur rôle global, bannir/débannir et révoquer leurs sessions. Ces actions passent par les API natives Better Auth et écrivent un journal Audit.

L'espace protégé `/app/settings` utilise également les API natives Better Auth pour modifier le nom, l'adresse email, le mot de passe, les préférences et les sessions. Le thème et la locale sont des champs utilisateur Better Auth persistés. L'avatar réutilise le champ `image`, mais son bouton reste désactivé jusqu'à l'implémentation réelle de Storage. La suppression d'un compte exige le mot de passe et reste bloquée tant que le compte possède des articles.

Le plugin Organization est activé avec Teams. Les owners créent et suppriment les organisations ; owners et admins gèrent invitations, rôles, membres et équipes selon les permissions natives. L'envoi d'une invitation nécessite `EMAIL_PROVIDER=resend` : sans fournisseur, l'API refuse la création plutôt que de produire une invitation non distribuée.
