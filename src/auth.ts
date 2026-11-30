import "server-only";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { admin, organization } from "better-auth/plugins";
import { headers } from "next/headers";
import { z } from "zod";
import { appConfig } from "@/config/app";
import { env } from "@/env";
import { sendAuthActionEmail } from "@/modules/email/server/send-auth-action-email";
import {
  afterAuthRequest,
  beforeAuthRequest,
  preventUserDeletionWithArticles
} from "@/modules/auth/server/auth-governance";
import { db } from "@/server/db";
import { logger } from "@/server/logger";

const emailEnabled = env.EMAIL_PROVIDER === "resend";

export const auth = betterAuth({
  appName: appConfig.name,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(db, { provider: "postgresql" }),
  advanced: {
    ipAddress: {
      ipAddressHeaders: ["x-forwarded-for"],
      trustedProxies: env.AUTH_TRUSTED_PROXY_IPS?.split(",")
        .map((value) => value.trim())
        .filter(Boolean)
    }
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 10 },
      "/sign-up/email": { window: 60, max: 5 },
      "/request-password-reset": { window: 60, max: 5 }
    }
  },
  account: {
    encryptOAuthTokens: true,
    accountLinking: { enabled: true, disableImplicitLinking: true }
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: env.AUTH_REGISTRATION === "disabled",
    minPasswordLength: 12,
    maxPasswordLength: 128,
    revokeSessionsOnPasswordReset: true,
    autoSignIn: false,
    requireEmailVerification: emailEnabled,
    customSyntheticUser: ({ coreFields, additionalFields, id }) => ({
      ...coreFields,
      role: "user",
      banned: false,
      banReason: null,
      banExpires: null,
      ...additionalFields,
      id
    }),
    sendResetPassword: emailEnabled
      ? async ({ user, token }) => {
          await sendAuthActionEmail({
            to: user.email,
            subject: `Réinitialisez votre mot de passe — ${appConfig.name}`,
            heading: "Réinitialisation du mot de passe",
            message:
              "Utilisez ce lien pour définir un nouveau mot de passe. Ignorez cet email si vous n'êtes pas à l'origine de la demande.",
            actionLabel: "Réinitialiser mon mot de passe",
            actionUrl: `${env.APP_URL}/reset-password/${encodeURIComponent(token)}`
          });
        }
      : undefined,
    onPasswordReset: async ({ user }) => {
      logger.info({ userId: user.id }, "User password reset completed");
    }
  },
  emailVerification: emailEnabled
    ? {
        sendOnSignUp: true,
        sendOnSignIn: true,
        expiresIn: 3600,
        sendVerificationEmail: async ({ user, token }) => {
          await sendAuthActionEmail({
            to: user.email,
            subject: `Vérifiez votre adresse email — ${appConfig.name}`,
            heading: "Vérification de votre adresse email",
            message: "Confirmez votre adresse email pour activer votre compte.",
            actionLabel: "Vérifier mon email",
            actionUrl: `${env.APP_URL}/verify-email/${encodeURIComponent(token)}`
          });
        }
      }
    : undefined,
  user: {
    additionalFields: {
      theme: {
        type: "string",
        defaultValue: "system",
        validator: { input: z.enum(["light", "dark", "system"]) }
      },
      locale: {
        type: "string",
        defaultValue: "fr-FR",
        validator: { input: z.enum(["fr-FR", "en-US"]) }
      }
    },
    changeEmail: {
      enabled: emailEnabled,
      sendChangeEmailConfirmation: emailEnabled
        ? async ({ user, newEmail, url }) => {
            await sendAuthActionEmail({
              to: user.email,
              subject: `Confirmez le changement d'adresse — ${appConfig.name}`,
              heading: "Changement d'adresse email",
              message: `Confirmez le changement de votre adresse email vers ${newEmail}.`,
              actionLabel: "Confirmer le changement",
              actionUrl: url
            });
          }
        : undefined
    },
    deleteUser: { enabled: true }
  },
  databaseHooks: {
    user: {
      delete: {
        before: async (user) => preventUserDeletionWithArticles(user.id)
      }
    }
  },
  hooks: {
    before: beforeAuthRequest,
    after: afterAuthRequest
  },
  plugins: [
    admin(),
    organization({
      organizationLimit: 20,
      membershipLimit: 250,
      invitationLimit: 100,
      invitationExpiresIn: 60 * 60 * 24 * 7,
      requireEmailVerificationOnInvitation: emailEnabled,
      teams: {
        enabled: true,
        maximumTeams: 50,
        maximumMembersPerTeam: 250
      },
      organizationHooks: {
        beforeCreateInvitation: async () => {
          if (!emailEnabled) {
            throw APIError.from("BAD_REQUEST", {
              code: "EMAIL_PROVIDER_REQUIRED",
              message:
                "Activez le fournisseur email pour envoyer une invitation."
            });
          }
        }
      },
      sendInvitationEmail: emailEnabled
        ? async ({ invitation, organization: invitedOrganization }) => {
            await sendAuthActionEmail({
              to: invitation.email,
              subject: `Invitation à rejoindre ${invitedOrganization.name} — ${appConfig.name}`,
              heading: `Rejoignez ${invitedOrganization.name}`,
              message:
                "Vous avez été invité à rejoindre cette organisation. Cette invitation expire dans 7 jours.",
              actionLabel: "Accepter l'invitation",
              actionUrl: `${env.APP_URL}/accept-invitation/${encodeURIComponent(invitation.id)}`
            });
          }
        : undefined
    })
  ]
});

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export type Session = typeof auth.$Infer.Session;
