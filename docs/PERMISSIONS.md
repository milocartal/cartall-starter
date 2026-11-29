# Permissions

Trois niveaux doivent rester distincts : rôle global de plateforme, futur rôle d'organisation et permission métier.

`protectedProcedure` garantit seulement une session. `adminProcedure` vérifie que le champ Better Auth `role` contient exactement `admin`. Un rôle nommé `organization-admin` ne confère aucun droit plateforme.

La propriété des Articles est contrôlée dans le service avec `authorId = session.user.id`. L'identifiant auteur n'est jamais accepté depuis le client. Les futurs services d'organisation devront vérifier simultanément l'organisation active, l'appartenance et l'action autorisée ; un `organizationId` client n'est qu'un sélecteur, jamais une preuve.

Les restrictions d'affichage et feature flags ne remplacent aucun contrôle serveur. Toute action administrative sensible devra aussi écrire une entrée Audit lorsque ce module sera implémenté.
