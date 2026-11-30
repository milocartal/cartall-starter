# Module Auth

Le module Auth utilise Better Auth et ses plugins Admin et Organization. `src/auth.ts` assemble l'instance serveur, `src/auth-client.ts` expose le client navigateur et `src/modules/auth` contient composants, schémas partagés, permissions et gouvernance serveur. Les modèles propres à l'authentification sont dans `prisma/schema/auth.prisma` ; Organizations reste un module séparé.

Les emails dépendent du module Email. Les mutations administratives natives passent par les hooks de gouvernance pour harmoniser restrictions et audit avec tRPC. Le rate limiting utilise PostgreSQL et le modèle `RateLimit`. Une suppression de compte est refusée tant que le compte possède des articles ou reste l'unique owner d'une organisation ; un transfert ou une suppression explicite doit précéder la suppression du compte.

Les tests unitaires couvrent les permissions et événements d'audit. Les tests PostgreSQL couvrent les routes natives, l'auto-rétrogradation et la suppression avec ressources. Pour retirer Auth, il faut d'abord remplacer les sessions, protections de routes et relations utilisateur de tous les modules consommateurs.

L'interface Settings est située dans `src/modules/auth/components` et assemblée par `/app/settings`. Elle couvre profil, email, mot de passe, sessions, préférences persistées et suppression. Le champ natif `image` est conservé comme point d'intégration du futur module Storage ; aucun upload fictif n'est exposé.
