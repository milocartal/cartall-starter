import "server-only";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { admin, organization, twoFactor } from "better-auth/plugins";
import { passkey } from "@better-auth/passkey";
import { headers } from "next/headers";
import { z } from "zod";
import { appConfig } from "@/config/app";
import { env, getEmailEnv, getPasskeyEnv, getSocialProvidersEnv } from "@/env";
import { sendAuthActionEmail } from "@/modules/email/server/send-auth-action-email";
import {
  afterAuthRequest,
  beforeAuthRequest,
  preventUnsafeUserDeletion
} from "@/modules/auth/server/auth-governance";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { organizationLimits } from "@/modules/organizations/config";
import { createBillingAuthPlugin } from "@/modules/billing/server/billing-plugin";
import {
  organizationAccessControl,
  organizationRoles
} from "@/modules/organizations/permissions";

const emailEnabled = env.EMAIL_PROVIDER === "resend";
const billingPlugin = createBillingAuthPlugin();
const passkeyEnv = getPasskeyEnv();
const socialProvidersEnv = getSocialProvidersEnv();
const socialProviders = {
  ...(socialProvidersEnv.github ? { github: socialProvidersEnv.github } : {}),
  ...(socialProvidersEnv.google ? { google: socialProvidersEnv.google } : {})
};

// Auth is server-only: validate the complete Resend configuration here rather
// than during evaluation of the shared environment module used by the client.
if (emailEnabled) getEmailEnv();

export const auth = betterAuth({
  appName: appConfig.name,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [env.APP_URL],
  database: prismaAdapter(db, { provider: "postgresql" }),
  socialProviders,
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
        sendVerificationEmail: async ({ user, url }) => {
          await sendAuthActionEmail({
            to: user.email,
            subject: `Vérifiez votre adresse email — ${appConfig.name}`,
            heading: "Vérification de votre adresse email",
            message: "Confirmez votre adresse email pour activer votre compte.",
            actionLabel: "Vérifier mon email",
            actionUrl: url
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
        before: async (user) => preventUnsafeUserDeletion(user.id)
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
      ac: organizationAccessControl,
      roles: organizationRoles,
      organizationLimit: organizationLimits.organizationsPerUser,
      membershipLimit: organizationLimits.membersPerOrganization,
      invitationLimit: organizationLimits.pendingInvitationsPerOrganization,
      invitationExpiresIn: organizationLimits.invitationExpiresInSeconds,
      requireEmailVerificationOnInvitation: emailEnabled,
      teams: {
        enabled: true,
        maximumTeams: organizationLimits.teamsPerOrganization,
        maximumMembersPerTeam: organizationLimits.membersPerTeam
      },
      organizationHooks: {
        beforeDeleteOrganization: async ({ organization: target }) => {
          const activeSubscription = await db.subscription.findFirst({
            where: {
              referenceId: target.id,
              status: {
                in: ["active", "trialing", "past_due", "unpaid", "paused"]
              }
            },
            select: { id: true }
          });
          if (activeSubscription) {
            throw APIError.from("BAD_REQUEST", {
              code: "ORGANIZATION_HAS_ACTIVE_SUBSCRIPTION",
              message:
                "Résiliez l'abonnement actif avant de supprimer l'organisation."
            });
          }
        },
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
    }),
    ...(env.AUTH_TWO_FACTOR_ENABLED
      ? [
          twoFactor({
            issuer: appConfig.name,
            skipVerificationOnEnable: false,
            allowPasswordless: true,
            backupCodeOptions: { storeBackupCodes: "encrypted" },
            accountLockout: {
              enabled: true,
              maxFailedAttempts: 8,
              durationSeconds: 15 * 60
            },
            twoFactorCookieMaxAge: 10 * 60,
            trustDeviceMaxAge: 30 * 24 * 60 * 60
          })
        ]
      : []),
    ...(passkeyEnv
      ? [
          passkey({
            rpID: passkeyEnv.rpID,
            rpName: appConfig.name,
            origin: passkeyEnv.origin,
            authenticatorSelection: {
              residentKey: "preferred",
              userVerification: "preferred"
            }
          })
        ]
      : []),
    ...(billingPlugin ? [billingPlugin] : [])
  ]
});

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export type Session = typeof auth.$Infer.Session;
