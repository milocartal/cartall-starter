# Sécurité

Les articles publics sont filtrés par `PUBLISHED` côté service. L'auteur provient de la session ; les mutations vérifient la propriété et ignorent tout identifiant d'auteur client. Le HTML est assaini à l'écriture et de nouveau à la lecture pour protéger les données historiques.

Better Auth impose CSRF/origines de confiance, limite les endpoints sensibles, désactive le linking OAuth implicite et révoque les sessions après reset. `adminProcedure` exige un rôle plateforme `admin`; un rôle d'organisation ne doit jamais satisfaire ce contrôle.

Les logs Pino masquent cookies, authorization, mots de passe et tokens. Ne pas ajouter de destinataire, token ou contenu personnel aux logs. Les erreurs tRPC internes sont remplacées par un message générique.

Avant production : relire les migrations, tester avec deux comptes, vérifier les headers via le proxy, utiliser un rate-limit partagé si plusieurs réplicas sont déployés et exécuter l'audit des dépendances.
