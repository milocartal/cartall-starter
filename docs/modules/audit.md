# Module Audit

Le module Audit stocke acteur, organisation optionnelle, action, type et identifiant de ressource, métadonnées contrôlées, identifiant de requête et date. Les lignes sont uniquement créées côté serveur et consultables via une procédure réservée aux administrateurs.

Les actions globales sur les utilisateurs, les modifications/suppressions d'articles par un administrateur et les mutations natives Organizations/Teams sont enregistrées. Pour ces dernières, l'organisation et la ressource proviennent d'abord de la réponse Better Auth ou de la ressource réellement ciblée, jamais seulement de l'organisation active de la session. Les métadonnées ne doivent jamais contenir mot de passe, token, cookie, contenu d'email ou donnée personnelle inutile.

L'écriture fiable effectue trois tentatives courtes. `requestId`, unique, rend une répétition idempotente. Une erreur persistante fait échouer la mutation administrative afin qu'une action sensible ne réussisse pas sans trace.

La migration `20261130150000_protect_audit_logs` installe une protection append-only PostgreSQL : les modifications et suppressions ordinaires sont refusées. L'unique modification admise est l'anonymisation de l'acteur produite par la clé étrangère `ON DELETE SET NULL`. La purge contrôlée active une variable locale à sa transaction, ne supprime que les lignes plus anciennes que `AUDIT_RETENTION_DAYS` (365 jours par défaut), et s'exécute avec `pnpm audit:purge`. Planifier cette commande dans un job Coolify distinct ; l'application web ne lance aucune purge implicite. Limiter l'accès SQL à la base demeure indispensable, car un propriétaire de base peut toujours désactiver un trigger.
