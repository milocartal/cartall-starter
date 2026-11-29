# Module Email

Le module Email dépend de Resend et React Email. Il est désactivé avec `EMAIL_PROVIDER=disabled`; lorsqu'il vaut `resend`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL` et `RESEND_FROM_NAME` deviennent obligatoires au premier envoi.

Les composants partagés (`EmailLayout`, `EmailHeader`, `EmailFooter`, `EmailButton`, `EmailText`) et le template d'action Auth sont dans `src/modules/email`. `pnpm email:dev` ouvre la prévisualisation sur le port 3001. Les rendus HTML et texte sont testés.

Aucun endpoint générique d'envoi n'est exposé au client. Pour retirer le module, supprimer le dossier, le mailer, les callbacks Better Auth et les variables Resend, puis désinstaller `resend` et `react-email`.
