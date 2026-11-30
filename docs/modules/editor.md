# Module Editor

Le module Editor encapsule Lexical et ses plugins React dans `src/modules/editor/components`. Il est exclusivement client et ne dépend ni de Prisma ni de secrets serveur. Articles l'utilise pour produire les versions JSON, HTML et texte d'un contenu.

La validation du JSON et l'assainissement du HTML restent sous la responsabilité du module consommateur côté serveur. Pour remplacer ou retirer Editor, conserver le contrat `bodyJson`/`bodyHtml`/`bodyTxt` ou prévoir une migration explicite des contenus existants.
