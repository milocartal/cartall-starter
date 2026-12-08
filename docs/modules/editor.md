# Module Editor

Le module Editor encapsule Lexical et ses plugins React dans `src/modules/editor/components`. Son interface d'édition est exclusivement client, tandis que `src/modules/editor/schema.ts` est partagé et ne dépend ni de Prisma ni de secrets serveur.

`bodyJson` est la représentation canonique. Le serveur valide une allowlist de nœuds, la profondeur, le nombre de nœuds, la taille du texte, les protocoles des liens et les références d'images. Il reconstruit ensuite `bodyHtml` et `bodyTxt`; les dérivés envoyés par un client ne font jamais autorité. Le HTML reconstruit passe encore par l'assainissement serveur avant persistance.

Lorsque Storage est actif, la barre d'outils accepte une image validée avec le purpose `ARTICLE_IMAGE`. Le nœud sérialisé ne contient qu'un `fileId` et un texte alternatif, jamais une URL externe. Articles vérifie dans la même transaction que le fichier est `READY`, appartient à l'auteur et n'est pas rattaché à un autre article. Une image de brouillon reste privée ; `/api/files/[id]` ne permet une lecture sans session que si son article est publié.

Les tests unitaires couvrent le rendu canonique, les nœuds inconnus, les liens dangereux, le contenu vide et la profondeur. Les tests PostgreSQL couvrent l'autorisation, le rattachement et le basculement de lecture lors de la publication. Pour remplacer ou retirer Editor, conserver le format JSON existant ou prévoir une migration explicite des contenus ; retirer aussi le nœud image et la relation Storage si cette intégration n'est pas reprise.
