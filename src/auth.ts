import "server-only";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";
import { admin } from "better-auth/plugins";
import { headers } from "next/headers";
import { appConfig } from "@/config/app";
import { env } from "@/env";
import { sendAuthActionEmail } from "@/modules/email/server/send-auth-action-email";
import { db } from "@/server/db";
import { logger } from "@/server/logger";

const emailEnabled = env.EMAIL_PROVIDER === "resend";

function queueAuthEmail(input: Parameters<typeof sendAuthActionEmail>[0]) {
  void sendAuthActionEmail(input).catch((error: unknown) => {
    logger.error(
      { errorType: error instanceof Error ? error.name : "UnknownError" },
      "Authentication email delivery failed"
    );
  });
}

export const auth = betterAuth({
  appName: appConfig.name,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(db, { provider: "postgresql" }),
  rateLimit: {
    enabled: true,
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
    disableSignUp: env.AUTH_REGISTRATION !== "public",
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
          queueAuthEmail({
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
          queueAuthEmail({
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
    changeEmail: {
      enabled: emailEnabled,
      sendChangeEmailConfirmation: emailEnabled
        ? async ({ user, newEmail, url }) => {
            queueAuthEmail({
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
  plugins: [admin()]
});

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export type Session = typeof auth.$Infer.Session;
