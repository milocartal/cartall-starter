# Module Audit

Le module Audit stocke acteur, organisation optionnelle, action, type et identifiant de ressource, métadonnées contrôlées et date. Les lignes sont uniquement créées côté serveur et consultables via une procédure réservée aux administrateurs.

Les actions globales sur les utilisateurs et les modifications/suppressions d'articles par un administrateur sont enregistrées. Les métadonnées ne doivent jamais contenir mot de passe, token, cookie, contenu d'email ou donnée personnelle inutile.

La rétention configurable et une protection d'append-only au niveau PostgreSQL restent à mettre en œuvre avant un usage réglementaire.
