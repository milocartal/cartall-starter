# Module Storage

Storage est un module optionnel privé par défaut, compatible AWS S3 et Garage via l'AWS SDK officiel. `STORAGE_PROVIDER=disabled` n'instancie aucun client et masque les contrôles d'upload. `STORAGE_PROVIDER=s3` exige l'ensemble des variables S3 au premier usage serveur.

## Flux sécurisé

1. `storage.createUpload` valide la portée, le rôle, la taille et le MIME déclaré, verrouille le quota PostgreSQL du propriétaire, puis crée une ligne `PENDING` expirant après dix minutes.
2. L'URL PUT, valable cinq minutes, cible exclusivement `temporary/<scope>/<id>`. Le navigateur ne connaît jamais la clé finale.
3. `storage.completeUpload` prend un lease atomique `VALIDATING`. Le nombre de leases actifs est limité globalement par `STORAGE_MAX_CONCURRENT_VALIDATIONS`.
4. Le serveur vérifie d'abord les métadonnées et la taille par `HEAD`, puis lit avec `If-Match` sur l'ETag observé. La validation est en flux : seuls les 8 Kio de signature sont conservés en mémoire, tandis que taille et SHA-256 sont calculés incrémentalement.
5. Une copie S3 conditionnelle sur ce même ETag publie les octets validés sous `final/<scope>/…`. Un second `HEAD` vérifie taille, checksum et identifiant avant le passage à `READY`.
6. `/api/files/[id]` vérifie la politique d'accès avant de rediriger vers une URL GET valable 60 secondes. Une session est requise sauf pour une `ARTICLE_IMAGE` effectivement rattachée à un article publié.

Une ancienne URL PUT peut rester techniquement utilisable jusqu'à son expiration, mais elle ne peut modifier que l'objet temporaire. Après validation, une nouvelle écriture temporaire n'altère donc jamais les octets servis depuis la clé finale. Le nettoyage conserve la référence temporaire jusqu'à l'expiration de cette URL, puis la supprime de façon rejouable.

## Politiques par usage

| `FilePurpose`          | Création                                    | Lecture                           | Administration      |
| ---------------------- | ------------------------------------------- | --------------------------------- | ------------------- |
| `USER_AVATAR`          | utilisateur propriétaire, sans organisation | tout utilisateur authentifié      | propriétaire        |
| `ORGANIZATION_LOGO`    | owner/admin de l'organisation               | membres actuels de l'organisation | owner/admin actuels |
| `GENERIC` personnel    | utilisateur propriétaire                    | propriétaire                      | propriétaire        |
| `GENERIC` organisation | membre actuel                               | membres actuels                   | owner/admin actuels |
| `ARTICLE_IMAGE`        | auteur authentifié, sans organisation       | auteur ; public si article publié | propriétaire        |

Les listes paginées ne retournent ni clé S3, ni checksum interne. `FileUpload`, `AvatarUpload`, `OrganizationLogoUpload` et `FileManager` sont les composants client réutilisables. Le dernier fournit import, liste paginée, téléchargement et suppression confirmée.

## Quotas, suppression et maintenance

Les quotas comptent les lignes `PENDING`, `VALIDATING` et `READY`. Une transaction et un verrou advisory par portée empêchent deux uploads concurrents de dépasser la limite. Les limites utilisateur et organisation sont indépendantes.

Une suppression passe d'abord la ligne à `DELETING`, puis supprime les objets S3. Les références Prisma et la ligne `File` ne sont supprimées qu'après le succès S3. En cas d'échec externe ou SQL, la ligne reste récupérable et `pnpm storage:cleanup` rejoue l'opération. Le job traite aussi les uploads expirés, leases abandonnés, échecs anciens et avatars/logos détachés, par lots de 100. Il peut être relancé sans dommage ; une clé S3 absente est un succès de suppression.

La migration additive `20261207100000_harden_storage_lifecycle` ajoute les clés temporaires, ETags, leases et état de suppression sans modifier les migrations historiques ni retirer de données.

## Variables

- `STORAGE_PROVIDER=disabled|s3`
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`
- `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
- `S3_FORCE_PATH_STYLE=true` pour Garage
- `STORAGE_MAX_FILE_SIZE_MB` (10 par défaut)
- `STORAGE_MAX_CONCURRENT_VALIDATIONS` (2 par défaut)
- `STORAGE_USER_MAX_FILES`, `STORAGE_USER_MAX_BYTES_MB`
- `STORAGE_ORGANIZATION_MAX_FILES`, `STORAGE_ORGANIZATION_MAX_BYTES_MB`

Les types acceptés sont JPEG, PNG, WebP et GIF pour les images, plus PDF pour un fichier générique. Une image d'article n'est rattachée qu'au moment de la transaction de création ou modification de l'article ; son identifiant est la seule donnée conservée dans le JSON Lexical. Étendre cette allowlist exige une détection réelle et des tests ; le nom ou le `Content-Type` client n'est jamais une autorité.

## Garage, CORS et tests

Le bucket reste privé. Son CORS doit autoriser l'origine exacte de `NEXT_PUBLIC_APP_URL`, la méthode `PUT` et l'en-tête `content-type`. `pnpm storage:verify` vérifie cette règle via l'API S3. Ne pas utiliser `*` en production.

Le profil local `docker compose --profile storage up -d garage` démarre Garage v2.6.0 avec le bucket isolé de développement décrit dans `tests/fixtures/garage/garage.toml`. Le test `tests/integration/storage-garage.test.ts`, activé par `STORAGE_S3_INTEGRATION=true`, configure le CORS de ce bucket et vérifie les vrais comportements S3. La CI lance ce serveur éphémère ; aucun service de production n'est utilisé.

Points d'intégration : modèle `File`, routeur `storage`, route `/api/files/[id]`, relations `User.avatarFile` et `Organization.logoFile`, target Docker `maintenance`, scripts `storage:verify` et `storage:cleanup`. Pour retirer le module, retirer ensemble ces relations, routes, composants, variables, scripts et migrations d'une nouvelle configuration assemblée ; ne jamais supprimer une migration d'une application déjà déployée.
