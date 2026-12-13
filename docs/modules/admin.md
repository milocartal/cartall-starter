# Module Admin

Le module Admin fournit les composants de gestion globale des utilisateurs. Il dépend du plugin Admin Better Auth, des procédures `adminProcedure` et du module Audit. Les pages restent sous `src/app/(admin)` et les composants métier sous `src/modules/admin`.

Les actions mutantes utilisent les API natives Better Auth ; leur audit et les restrictions communes sont centralisés dans le module Auth afin que les appels HTTP natifs et tRPC aient le même comportement. Le rôle `admin` est global et ne doit jamais être confondu avec un rôle d'organisation. `/admin/organizations` fournit une consultation en lecture seule des organisations, membres et équipes ; il ne contourne pas leurs permissions natives pour les modifier.
