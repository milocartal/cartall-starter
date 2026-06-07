import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";
import { headers } from "next/headers";
import { db as prisma } from "@/server/db"; // singleton
import { sendMail } from "@/lib/mailer";
import { encryptToken } from "./lib/utils";
import { env } from "./env";

export const auth = betterAuth({
  appName: "cartall-starter",
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  account: {
    accountLinking: {
      enabled: true, // Permet de lier plusieurs méthodes d'authentification à un même compte utilisateur
    },
  },

  // Configuration pour l'authentification par email et mot de passe
  emailAndPassword: {
    enabled: true, // Active l'authentification par email et mot de passe
    autoSignIn: false, // Ne pas connecter automatiquement après l'inscription pour forcer la vérification de l'email
    requireEmailVerification: true, // Exige la vérification de l'email avant de pouvoir se connecter
    sendResetPassword: async ({ user, token }) => {
      // Envoie un email de réinitialisation de mot de passe
      const name = user.name ?? user.email.split("@")[0];

      const customUrl = `${env.NEXT_PUBLIC_APP_URL}/reset-password/${token}`; // URL personnalisée pour la réinitialisation du mot de passe : redirect vers une page dédiée qui affichera un message de succès ou d'erreur

      await sendMail({
        to: user.email,
        subject: "Réinitialisez votre mot de passe - Cart'All Starter",
        text: `Bonjour ${name},\n\nVous avez demandé à réinitialiser votre mot de passe.\n\nCliquez sur ce lien pour créer un nouveau mot de passe :\n${customUrl}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email.\n\nCe lien expirera dans 1 heure.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Réinitialisation de mot de passe</h2>
            <p>Bonjour <strong>${name}</strong>,</p>
            <p>Vous avez demandé à réinitialiser votre mot de passe pour votre compte Cart'All Starter.</p>
            <p style="margin: 30px 0;">
              <a href="${customUrl}" style="background-color: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Réinitialiser mon mot de passe</a>
            </p>
            <p style="color: #666; font-size: 14px;">Ou copiez ce lien dans votre navigateur :</p>
            <p style="color: #0070f3; word-break: break-all; font-size: 12px;">${customUrl}</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
            <p style="font-size: 12px; color: #999;">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email. Ce lien expirera dans 1 heure.</p>
          </div>
        `,
      });
    },
    onPasswordReset: async ({ user }) => {
      // Logique après la réinitialisation du mot de passe
      console.log(`Password for user ${user.email} has been reset.`);
    },
  },

  // Configuration pour la vérification de l'email après l'inscription
  emailVerification: {
    sendVerificationEmail: async ({ user, token }) => {
      // Envoie un email de vérification d'adresse email après l'inscription
      const name = user.name ?? user.email.split("@")[0];

      const customUrl = `${env.NEXT_PUBLIC_APP_URL}/verify-email/${token}`; // URL personnalisée pour la vérification de l'email : redirect vers une page dédiée qui affichera un message de succès ou d'erreur

      await sendMail({
        to: user.email,
        subject: "Vérifiez votre email - Cart'All Starter",
        text: `Bonjour ${name},\n\nBienvenue sur Cart'All Starter !\n\nPour terminer votre inscription, veuillez vérifier votre adresse email en cliquant sur ce lien :\n${customUrl}\n\nSi vous n'êtes pas à l'origine de cette inscription, ignorez cet email.`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h2 style="color: #333;">Bienvenue sur Cart'All Starter ! 🚀</h2>
            <p>Bonjour <strong>${name}</strong>,</p>
            <p>Merci de vous être inscrit ! Pour activer votre compte et accéder à toutes les fonctionnalités, veuillez vérifier votre adresse email.</p>
            <p style="margin: 30px 0;">
              <a href="${customUrl}" style="background-color: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Vérifier mon email</a>
            </p>
            <p style="color: #666; font-size: 14px;">Ou copiez ce lien dans votre navigateur :</p>
            <p style="color: #0070f3; word-break: break-all; font-size: 12px;">${customUrl}</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
            <p style="font-size: 12px; color: #999;">Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email en toute sécurité.</p>
          </div>
        `,
      });
    },
  },

  // Vous pouvez ajouter d'autres méthodes d'authentification (OAuth, SMS, etc.) ici
  plugins: [],

  // Hooks pour chiffrer les tokens d'accès et de rafraîchissement avant de les stocker dans la base de données
  databaseHooks: {
    account: {
      create: {
        async before(account) {
          const withEncryptedTokens = { ...account };
          if (account.accessToken) {
            const encryptedAccessToken = encryptToken(account.accessToken);
            withEncryptedTokens.accessToken = encryptedAccessToken;
          }
          if (account.refreshToken) {
            const encryptedRefreshToken = encryptToken(account.refreshToken);
            withEncryptedTokens.refreshToken = encryptedRefreshToken;
          }
          return {
            data: withEncryptedTokens,
          };
        },
      },
    },
  },

  // Hooks pour envoyer un email de confirmation lors du changement d'adresse email
  user: {
    changeEmail: {
      enabled: true,
      sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
        const name = user.name ?? user.email.split("@")[0];

        await sendMail({
          to: user.email, // Sent to the CURRENT email
          subject: "Confirmez le changement d'email - Cart'All Starter",
          text: `Bonjour ${name},\n\nVous avez demandé à changer votre adresse email vers : ${newEmail}\n\nPour confirmer ce changement, cliquez sur ce lien :\n${url}\n\nSi vous n'êtes pas à l'origine de cette demande, ignorez cet email et changez votre mot de passe immédiatement.`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #333;">Changement d'adresse email</h2>
              <p>Bonjour <strong>${name}</strong>,</p>
              <p>Vous avez demandé à changer votre adresse email de :</p>
              <p style="margin: 10px 0; padding: 10px; background: #f5f5f5; border-radius: 4px;">
                <strong>${user.email}</strong><br/>
                vers<br/>
                <strong>${newEmail}</strong>
              </p>
              <p>Pour confirmer ce changement, cliquez sur le bouton ci-dessous :</p>
              <p style="margin: 30px 0;">
                <a href="${url}" style="background-color: #0070f3; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">Confirmer le changement</a>
              </p>
              <p style="color: #666; font-size: 14px;">Ou copiez ce lien dans votre navigateur :</p>
              <p style="color: #0070f3; word-break: break-all; font-size: 12px;">${url}</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;" />
              <p style="font-size: 12px; color: #ff4444;">⚠️ Si vous n'êtes pas à l'origine de cette demande, <strong>ignorez cet email et changez votre mot de passe immédiatement</strong>.</p>
            </div>
          `,
        });
      },
    },
  },
});

/**
 * Retrieves the current authentication session.
 *
 * @returns A promise that resolves to the current session object, or null if no session exists.
 *
 * @remarks
 * This function uses the auth API to fetch the session with the current request headers.
 * The headers are asynchronously retrieved and passed to the session retrieval method.
 *
 * @example
 * ```typescript
 * const session = await getSession();
 * if (session) {
 *   console.log('User is authenticated:', session.user);
 * }
 * ```
 */
export async function getSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export type Session = typeof auth.$Infer.Session;
