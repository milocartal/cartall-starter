# Module PDF

PDF est un module optionnel basé sur `puppeteer-core`. `PDF_PROVIDER=disabled` n'importe pas Puppeteer à l'exécution et le runner Docker léger ne contient pas Chromium. L'image `pdf-runner` doit être construite explicitement pour les projets qui activent le module.

## Génération maîtrisée

Le service accepte uniquement un identifiant de template et des données Zod bornées ; il n'expose aucune API « URL vers PDF » ni HTML arbitraire. L'exemple `renderExamplePdfTemplate` échappe chaque valeur et produit un document autonome. Les options validées couvrent A4/A3/Letter, portrait/paysage, marges, header et footer avec pagination. Les règles CSS incluent l'impression des couleurs, les lignes insécables et un utilitaire de saut de page.

`generateExamplePdf` retourne un `Buffer`. La route authentifiée `/api/pdf/example` illustre le téléchargement privé avec `no-store`. Les fonctions d'intégration optionnelles :

- `generateAndStoreExamplePdf` écrit le Buffer dans Storage via un upload serveur vérifié, sous une clé finale privée et dans le quota User/Organization ;
- `generateAndEmailExamplePdf` joint le Buffer à un email Resend via le module Email.

Ces fonctions échouent explicitement si leur fournisseur dépendant est désactivé.

## Sécurité et ressources

JavaScript est désactivé dans la page. Les protocoles autres que `about:`, `data:` et `blob:` sont bloqués par défaut. Pour autoriser une ressource HTTP(S), il faut activer `PDF_ALLOW_REMOTE_RESOURCES`, ajouter son hostname exact à `PDF_ALLOWED_REMOTE_HOSTS`, puis passer la vérification DNS qui refuse loopback, réseaux privés, link-local, metadata et plages réservées. Les templates actuels n'emploient que des images data URL ; l'autorisation distante prépare les polices/CDN de confiance sans accepter une URL utilisateur.

Le service limite : taille HTML, taille du Buffer final, concurrence globale, attente de file, navigation et génération par timeout. Seuls 128 Mio de heap JavaScript Chromium sont autorisés et chaque browser est fermé dans un `finally`, succès ou erreur. La limite mémoire dure du processus Chromium reste à imposer au conteneur Coolify/Docker ; la concurrence doit être dimensionnée avec cette limite.

Le flag `--no-sandbox` est nécessaire dans l'image conteneur dédiée. Le risque est réduit par l'utilisateur non-root, les templates contrôlés, JavaScript désactivé, le blocage réseau et l'isolation du conteneur. Ne jamais utiliser ce service pour rendre du HTML non fiable.

## Variables

- `PDF_PROVIDER=disabled|puppeteer`
- `PDF_CHROMIUM_EXECUTABLE_PATH`
- `PDF_MAX_CONCURRENT` (1 à 8, 2 par défaut)
- `PDF_TIMEOUT_MS` (1 s à 120 s, 30 s par défaut)
- `PDF_MAX_HTML_KB` (256 par défaut)
- `PDF_MAX_OUTPUT_MB` (10 par défaut)
- `PDF_ALLOW_REMOTE_RESOURCES=false`
- `PDF_ALLOWED_REMOTE_HOSTS` (liste séparée par des virgules)

## Tests, Docker et retrait

Les tests unitaires couvrent échappement, bornes et réseaux interdits. `tests/integration/pdf-generation.test.ts` lance un vrai Chrome/Chromium isolé et vérifie le Buffer `%PDF`; la CI utilise le Chrome du runner. Le test Garage vérifie séparément le chemin d'écriture serveur d'un PDF dans Storage.

Construire l'image avec `docker build --target pdf-runner -t cartall-pdf .`. Dans Coolify, utiliser cette target, définir `PDF_PROVIDER=puppeteer`, conserver `/usr/bin/chromium` et fixer mémoire/CPU du conteneur. Le runner standard reste la target finale par défaut.

Points d'assemblage : dépendance optionnelle `puppeteer-core`, variables, target `pdf-runner`, `src/modules/pdf`, route `/api/pdf/example`, fonctions d'intégration Email/Storage et tests. Son retrait ne doit laisser aucune variable requise ni binaire Chromium dans l'image standard.
