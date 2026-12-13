# Sécurité

Les articles publics sont filtrés par `PUBLISHED` côté service. L'auteur provient de la session ; les mutations vérifient la propriété et ignorent tout identifiant d'auteur client. Le HTML est assaini à l'écriture et de nouveau à la lecture pour protéger les données historiques.

Better Auth impose CSRF/origines de confiance, limite les endpoints sensibles, désactive le linking OAuth implicite et révoque les sessions après reset. `adminProcedure` exige un rôle plateforme `admin`; un rôle d'organisation ne doit jamais satisfaire ce contrôle.

La 2FA TOTP n'est marquée active qu'après vérification d'un premier code. Les codes de récupération sont chiffrés au repos et renouvelés en bloc ; les tentatives de second facteur provoquent un verrouillage temporaire partagé en base. Les passkeys fixent explicitement origin et RP ID. Les journaux d'audit n'incluent aucun mot de passe, secret TOTP, code ou assertion WebAuthn.

Les logs Pino masquent cookies, authorization, mots de passe et tokens. Ne pas ajouter de destinataire, token ou contenu personnel aux logs. Les erreurs tRPC internes sont remplacées par un message générique.

Avant production : relire les migrations, tester avec deux comptes, vérifier les headers via le proxy, conserver le rate-limit PostgreSQL partagé et exécuter `pnpm audit --prod`. La validation du 8 décembre 2026 ne signale aucune vulnérabilité connue ; l’override `cross-spawn >= 7.1.1` doit rester jusqu’à la mise à niveau de toutes ses chaînes transitives.

Storage conserve les buckets privés. Les URLs d'upload et de téléchargement expirent rapidement, et l'accès est revérifié à chaque demande. Taille, type réel et checksum sont contrôlés côté serveur après upload ; l'extension, le nom et le MIME navigateur ne sont jamais considérés comme une preuve. Une clé d'organisation ne doit donner accès qu'au bucket prévu, et les tâches de nettoyage doivent utiliser un compte dédié au même périmètre.
