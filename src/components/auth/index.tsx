export * from "./connection-button";
export * from "./forgot-password";
export * from "./login";
export * from "./register";
export * from "./reset-password";
export * from "./verify-email";

/**
 * Ce module regroupe tous les composants liés à l'authentification, tels que les formulaires de connexion, d'inscription, de réinitialisation de mot de passe et de vérification d'email. Chaque composant est conçu pour être utilisé dans les pages correspondantes de l'application, offrant une expérience utilisateur cohérente et sécurisée.
 *
 * Les composants inclus sont :
 * - `ConnectionButton` : Un bouton pour déclencher les actions d'authentification (connexion, inscription, etc.).
 * - `ForgotPasswordForm` : Un formulaire pour demander la réinitialisation du mot de passe.
 * - `LoginForm` : Un formulaire pour se connecter avec un email et un mot de passe.
 * - `RegisterForm` : Un formulaire pour créer un nouveau compte utilisateur.
 * - `ResetPasswordForm` : Un formulaire pour définir un nouveau mot de passe après avoir reçu un lien de réinitialisation.
 * - `VerifyEmailPage` : Une page pour vérifier l'adresse email après l'inscription.
 *
 * Chaque composant utilise des bibliothèques telles que React Hook Form et Zod pour la validation des formulaires, ainsi que des notifications pour informer les utilisateurs des succès ou des erreurs lors des différentes étapes du processus d'authentification.
 */
