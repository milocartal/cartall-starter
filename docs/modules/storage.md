# Module Storage

Storage est un module optionnel privé par défaut, compatible AWS S3 et Garage via l'AWS SDK officiel. `STORAGE_PROVIDER=disabled` n'instancie aucun client et masque les contrôles d'upload. `STORAGE_PROVIDER=s3` exige l'ensemble des variables S3 validées au démarrage.

## Flux sécurisé

1. `storage.createUpload` valide taille, MIME déclaré, propriétaire, organisation et rôle, puis crée un enregistrement `PENDING` expirant après dix minutes.
2. Le navigateur envoie directement le fichier avec une URL PUT valable cinq minutes. Le bucket n'est jamais public.
3. `storage.completeUpload` relit l'objet depuis S3, impose la taille exacte, détecte le type depuis les octets avec `file-type`, calcule SHA-256, puis passe le fichier à `READY`. Un objet invalide est supprimé et marqué `FAILED`.
4. `/api/files/[id]` vérifie la session et l'accès avant de rediriger vers une URL GET valable 60 secondes.

Les fichiers personnels ne sont lisibles et administrables que par leur propriétaire. Pour un fichier d'organisation, l'appartenance courante est requise en lecture et un rôle owner/admin en suppression, y compris pour l'utilisateur qui avait effectué l'upload. Les avatars et logos utilisent les mêmes contrôles et stockent seulement une route applicative stable dans Better Auth.

## Données et maintenance

La migration additive `20261130170000_add_storage` crée les enums et la table `file`, puis ajoute `avatarFileId` et `logoFileId`. Elle ne supprime ni ne transforme aucune donnée existante. Les suppressions de User/Organization détachent les fichiers afin qu'un incident externe ne bloque pas les opérations métier.

`pnpm storage:cleanup` traite par lots de 100 les uploads expirés, échecs anciens et objets détachés depuis plus de 24 heures. Planifier cette commande régulièrement avec l'image Docker `maintenance`. La commande est idempotente : une clé déjà absente est tout de même retirée de la base. Surveiller et relancer jusqu'à obtenir zéro pour absorber un backlog.

## Variables

- `STORAGE_PROVIDER=disabled|s3`
- `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET`
- `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
- `S3_FORCE_PATH_STYLE=true` pour Garage
- `STORAGE_MAX_FILE_SIZE_MB` (1 à 100, 10 par défaut)

Les types acceptés sont JPEG, PNG, WebP et GIF pour les images, plus PDF pour un fichier générique. Étendre cette allowlist exige d'ajouter une détection réelle correspondante et des tests ; le nom ou le `Content-Type` client ne suffit jamais.
