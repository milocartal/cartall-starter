# Module Organizations

Le module Organizations repose sur le plugin Organization natif de Better Auth avec Teams activé. Son code extractible se trouve dans `src/modules/organizations`, ses pages dans `/app/organizations` et son adaptateur tRPC dans `src/server/api/routers/organization.ts`. Les tables `organization`, `member`, `invitation`, `team` et `team_member` sont décrites par `prisma/schema/organizations.prisma` et créées par une migration additive.

## Dépendances et intégrations

- Auth : identité, sessions, rôles owner/admin/member et API natives de mutation.
- Email : envoi attendu de chaque invitation ; la création est refusée lorsque Resend est désactivé.
- Prisma : lecture des vues serveur et vérification d'appartenance.
- tRPC : `organizationProcedure` exige un `organizationId` explicite et injecte le membre vérifié.
- Admin : consultation globale en lecture seule sous `/admin/organizations`.

Les limites sont centralisées dans `src/modules/organizations/config.ts` : organisations par utilisateur, membres et invitations en attente par organisation, durée d'invitation, équipes par organisation et membres par équipe. Le contrôle d'accès natif Better Auth est étendu dans `permissions.ts` avec les ressources `workspace` et `content`, ce qui permet aux futurs modules métier d'ajouter leurs actions sans confondre rôle de plateforme et rôle d'organisation.

Le sélecteur met à jour `activeOrganizationId` et dirige vers les paramètres correspondants. Ce champ de session est un confort d'interface ; les services métier doivent toujours recevoir leur organisation explicitement et vérifier l'appartenance. Les actions sensibles de l'interface utilisent `authClient.organization.*`, ce qui conserve les permissions officielles Better Auth.

`organization.workspace` applique la permission de lecture avant toute requête. Les owner/admin voient les emails des membres et les invitations en attente ; un membre standard ne reçoit ni invitations ni adresse email de membre ou d'équipe. La liste des équipes reste visible aux membres, sans donnée personnelle inutile. La suppression d'un compte est refusée tant qu'il est l'unique owner d'au moins une organisation : il faut transférer la propriété, ajouter un autre owner ou supprimer l'organisation auparavant.

## Invitations et inscription

Une invitation expire après sept jours. Son email pointe vers `/accept-invitation/[id]`. En mode `AUTH_REGISTRATION=invitation`, l'inscription n'est acceptée que si l'identifiant transmis correspond à une invitation en attente, non expirée et au même email. Le lien de connexion et la vérification d'email conservent l'URL de retour vers cette invitation. L'acceptation crée le membre et, lorsque demandé, ses associations d'équipe via Better Auth.

## Extraction future

Pour extraire ce module dans Create Cart'All App, assembler le plugin serveur/client, le schéma et sa migration, `src/modules/organizations`, le routeur, les pages et la dépendance Email. Retirer le module nécessite d'abord supprimer les relations User/Session, les liens de navigation et les pages Admin. Aucun package workspace ou CLI n'est requis pour cette frontière.
