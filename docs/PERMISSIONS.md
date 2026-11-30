# Permissions

Trois niveaux restent distincts : rôle global de plateforme, rôle d'organisation et permission métier.

`protectedProcedure` garantit seulement une session. `adminProcedure` vérifie que le champ Better Auth `role` contient exactement `admin`. Un rôle nommé `organization-admin` ne confère aucun droit plateforme.

La propriété des Articles est contrôlée dans le service avec `authorId = session.user.id`. L'identifiant auteur n'est jamais accepté depuis le client. `organizationProcedure` exige un `organizationId` explicite et vérifie l'appartenance en base. Les mutations Organizations/Teams repassent ensuite par Better Auth pour vérifier l'action autorisée au rôle owner/admin/member. Les lectures utilisent les mêmes permissions Better Auth étendues (`workspace.read*`) et minimisent les données selon le rôle. L'organisation active de session et un `organizationId` client ne sont jamais considérés comme une preuve d'accès.

Les restrictions d'affichage et feature flags ne remplacent aucun contrôle serveur. Les mutations natives Admin et Organizations sont journalisées après leur réussite, sans mot de passe, token ni adresse d'invitation dans les métadonnées. Les permissions métier extensibles sont déclarées dans `src/modules/organizations/permissions.ts` puis partagées par les plugins Better Auth serveur et client ; l'autorisation finale reste toujours vérifiée côté serveur.
