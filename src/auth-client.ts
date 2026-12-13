import { createAuthClient } from "better-auth/client";
import type { auth } from "@/auth";
import {
  adminClient,
  inferAdditionalFields,
  organizationClient,
  twoFactorClient
} from "better-auth/client/plugins";
import { stripeClient } from "@better-auth/stripe/client";
import { passkeyClient } from "@better-auth/passkey/client";
import { env } from "@/env";
import {
  organizationAccessControl,
  organizationRoles
} from "@/modules/organizations/permissions";

export const authClient = createAuthClient({
  baseURL: env.NEXT_PUBLIC_APP_URL,
  plugins: [
    adminClient(),
    organizationClient({
      ac: organizationAccessControl,
      roles: organizationRoles,
      teams: { enabled: true }
    }),
    twoFactorClient({ twoFactorPage: "/two-factor" }),
    passkeyClient(),
    stripeClient({ subscription: true }),
    inferAdditionalFields<typeof auth>()
  ]
});

// Keep shared component props aligned with the actually enabled server plugins.
// Client plugins remain registered for typed actions but can be disabled server-side.
export type Session = typeof auth.$Infer.Session;

/**
 * Récupère la session utilisateur actuelle.
 *
 * @returns Une promesse contenant les informations de session ou null si non connecté
 * @example
 * const session = await getSession();
 * if (session) {
 *   console.log('Utilisateur connecté:', session.user);
 * }
 */
export function getSession() {
  return authClient.getSession();
}

/**
 * Crée un nouveau compte utilisateur avec email et mot de passe.
 * Un email de vérification sera envoyé à l'adresse fournie.
 *
 * @param params - Les informations de création de compte
 * @param params.name - Le nom complet de l'utilisateur
 * @param params.email - L'adresse email de l'utilisateur
 * @param params.password - Le mot de passe (minimum 8 caractères recommandé)
 * @param params.image - L'URL de l'image de profil (optionnel)
 * @returns Un objet contenant les données de création ou une erreur
 * @example
 * const result = await signUpEmail({
 *   name: 'Jean Dupont',
 *   email: 'jean@example.com',
 *   password: 'motdepasse123'
 * });
 * if (result.error) {
 *   console.error('Erreur:', result.error.message);
 * }
 */
export async function signUpEmail({
  name,
  email,
  password,
  image,
  invitationId,
  callbackURL = "/login"
}: {
  name: string;
  email: string;
  password: string;
  image?: string;
  invitationId?: string;
  callbackURL?: string;
}) {
  const result = await authClient.signUp.email(
    {
      name,
      email,
      password,
      image,
      callbackURL
    },
    {
      headers: invitationId ? { "x-invitation-id": invitationId } : undefined,
      onError: (ctx) => {
        // Handle the error
        if (ctx.error.status === 403) {
          alert("Please verify your email address");
        }
        //you can also show the original error message
        alert(ctx.error.message);
      }
    }
  );

  return result;
}

/**
 * Connecte un utilisateur avec son email et mot de passe.
 * Redirige automatiquement vers le dashboard en cas de succès.
 *
 * @param params - Les identifiants de connexion
 * @param params.email - L'adresse email de l'utilisateur
 * @param params.password - Le mot de passe de l'utilisateur
 * @param params.rememberMe - Maintenir la connexion active (défaut: false)
 * @returns Un objet contenant les données de session ou une erreur
 * @example
 * const result = await signInEmail({
 *   email: 'jean@example.com',
 *   password: 'motdepasse123',
 *   rememberMe: true
 * });
 * if (result.error) {
 *   console.error('Erreur de connexion:', result.error.message);
 * }
 */
export async function signInEmail({
  email,
  password,
  rememberMe = false,
  callbackURL = "/app"
}: {
  email: string;
  password: string;
  rememberMe?: boolean;
  callbackURL?: string;
}) {
  const result = await authClient.signIn.email({
    email,
    password,
    rememberMe,
    callbackURL
  });

  return result;
}

/**
 * Envoie un email de vérification à l'adresse spécifiée.
 * Utilisé pour confirmer l'adresse email d'un utilisateur.
 *
 * @param email - L'adresse email à vérifier
 * @throws {Error} Si l'envoi échoue
 * @example
 * try {
 *   await sendVerificationEmail('jean@example.com');
 *   console.log('Email de vérification envoyé');
 * } catch (error) {
 *   console.error('Erreur:', error.message);
 * }
 */
export async function sendVerificationEmail(email: string) {
  const { error } = await authClient.sendVerificationEmail({
    email,
    callbackURL: "/"
  });
  if (error) {
    throw new Error(
      error.message || "Une erreur est survenue lors de la connexion"
    );
  }
}

/**
 * Déconnecte l'utilisateur actuel et supprime sa session.
 * Peut rediriger vers une URL spécifique après la déconnexion.
 *
 * @param options - Options de déconnexion
 * @param options.callback - URL de redirection après déconnexion (optionnel)
 * @returns Un objet contenant le résultat de la déconnexion
 * @example
 * // Déconnexion simple
 * await signOut();
 *
 * // Déconnexion avec redirection
 * await signOut({ callback: '/login' });
 */
export async function signOut({ callback }: { callback?: string } = {}) {
  if (callback) {
    return await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          window.location.assign(callback);
        }
      }
    });
  } else {
    return await authClient.signOut();
  }
}

/**
 * Demande la réinitialisation du mot de passe pour un utilisateur.
 * Envoie un email contenant un lien de réinitialisation.
 *
 * @param email - L'adresse email de l'utilisateur
 * @returns Un objet contenant le résultat de la demande ou une erreur
 * @example
 * const result = await requestPasswordReset('jean@example.com');
 * if (result.error) {
 *   console.error('Erreur:', result.error.message);
 * } else {
 *   console.log('Email de réinitialisation envoyé');
 * }
 */
export async function requestPasswordReset(email: string) {
  const result = await authClient.requestPasswordReset({
    email
  });

  return result;
}

/**
 * Réinitialise le mot de passe d'un utilisateur avec un token valide.
 * Le token est généralement envoyé par email via requestPasswordReset.
 *
 * @param params - Les paramètres de réinitialisation
 * @param params.token - Le token de réinitialisation reçu par email
 * @param params.newPassword - Le nouveau mot de passe à définir
 * @returns Un objet contenant le résultat de la réinitialisation ou une erreur
 * @example
 * const result = await resetPassword({
 *   token: 'abc123...',
 *   newPassword: 'nouveauMotDePasse123'
 * });
 * if (result.error) {
 *   console.error('Le lien est invalide ou a expiré');
 * }
 */
export async function resetPassword({
  token,
  newPassword
}: {
  token: string;
  newPassword: string;
}) {
  const result = await authClient.resetPassword({
    newPassword,
    token
  });

  return result;
}

/**
 * Vérifie l'adresse email d'un utilisateur avec un token.
 * Le token est envoyé par email lors de l'inscription ou via sendVerificationEmail.
 *
 * @param token - Le token de vérification reçu par email
 * @returns Un objet contenant le résultat de la vérification ou une erreur
 * @example
 * const result = await verifyEmail('abc123...');
 * if (result.error) {
 *   console.error('Le lien de vérification est invalide ou a expiré');
 * } else {
 *   console.log('Email vérifié avec succès');
 * }
 */
export async function verifyEmail(token: string) {
  const result = await authClient.verifyEmail({
    query: { token }
  });

  return result;
}
