import { TRPCError } from "@trpc/server";
import { hash } from "argon2";
import { z } from "zod";
import { sendMail } from "@/lib/mailer";
import { createTRPCRouter, publicProcedure } from "@/server/api/trpc";
import { issueToken } from "@/server/auth/password-token";
import {
  issueEmailVerificationToken,
  consumeEmailTokenAndVerifyEmail
} from "@/server/auth/verify-email-token";
import { db } from "@/server/db";
import { consumeTokenAndSetPassword } from "@/server/auth/password-token";

export const authRouter = createTRPCRouter({
  register: publicProcedure
    .input(
      z.object({
        email: z.string().email("Email invalide"),
        password: z
          .string()
          .min(8, "Le mot de passe doit contenir au moins 8 caractères"),
        name: z.string().min(2, "Le nom doit contenir au moins 2 caractères")
      })
    )
    .mutation(async ({ input }) => {
      try {
        // Vérifier si l'utilisateur existe déjà
        const existingUser = await db.user.findUnique({
          where: { email: input.email }
        });

        if (existingUser) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "Un compte existe déjà avec cet email"
          });
        }

        // Créer l'utilisateur
        const user = await db.user.create({
          data: {
            email: input.email,
            name: input.name
          }
        });

        // Générer et envoyer le token de vérification email
        const { url } = await issueEmailVerificationToken(input.email);

        // Envoyer l'email de vérification
        await sendMail({
          to: input.email,
          subject: "Vérifiez votre email - Cart’All",
          text: `Bonjour ${input.name},\n\nMerci de vous être inscrit sur Cart’All !\n\nPour vérifier votre email, cliquez sur le lien suivant :\n${url}\n\nCe lien expirera dans 24 heures.\n\nSi vous n'avez pas créé de compte, vous pouvez ignorer cet email.\n\nCordialement,\nL'équipe Cart’All`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
							<h2 style="color: #333;">Bienvenue sur Cart’All !</h2>
              <p>Bonjour <strong>${input.name}</strong>,</p>
							<p>Merci de vous être inscrit sur Cart’All !</p>
              <p>Pour vérifier votre email et activer votre compte, cliquez sur le bouton ci-dessous :</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${url}" style="background-color: #0070f3; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Vérifier mon email</a>
              </div>
              <p style="color: #666; font-size: 14px;">Ou copiez ce lien dans votre navigateur :</p>
              <p style="color: #0070f3; word-break: break-all; font-size: 14px;">${url}</p>
              <p style="color: #999; font-size: 12px; margin-top: 30px;">Ce lien expirera dans 24 heures.</p>
              <p style="color: #999; font-size: 12px;">Si vous n'avez pas créé de compte, vous pouvez ignorer cet email.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
							<p style="color: #999; font-size: 12px; text-align: center;">L'équipe Cart’All</p>
            </div>
          `
        }).catch((error) => {
          console.error(
            "Erreur lors de l'envoi de l'email de vérification:",
            error
          );
          // On ne bloque pas l'inscription si l'email échoue
        });

        // En développement, on peut log l'URL
        console.log("🔗 Lien de vérification email:", url);

        return {
          success: true,
          message:
            "Compte créé avec succès. Un email de vérification vous a été envoyé.",
          userId: user.id,
          // En développement, on peut retourner l'URL
          verificationUrl:
            process.env.NODE_ENV === "development" ? url : undefined
        };
      } catch (error) {
        // Si c'est déjà une TRPCError, la relancer
        if (error instanceof TRPCError) {
          throw error;
        }

        // Gérer les erreurs de base de données
        console.error("Erreur lors de l'inscription:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Une erreur est survenue lors de la création du compte"
        });
      }
    }),

  forgotPassword: publicProcedure
    .input(
      z.object({
        email: z.string().email("Email invalide")
      })
    )
    .mutation(async ({ input }) => {
      try {
        const user = await db.user.findUnique({
          where: { email: input.email }
        });

        // Ne pas révéler si l'email existe ou non (sécurité)
        if (!user) {
          return {
            success: true,
            message:
              "Si un compte existe avec cet email, vous recevrez un lien de réinitialisation."
          };
        }

        // Générer le token de réinitialisation
        const { url } = await issueToken(user.id, "RESET");

        // Envoyer l'email de réinitialisation
        await sendMail({
          to: input.email,
          subject: "Réinitialisation de votre mot de passe - Cart’All",
          text: `Bonjour,\n\nVous avez demandé à réinitialiser votre mot de passe sur Cart’All.\n\nPour créer un nouveau mot de passe, cliquez sur le lien suivant :\n${url}\n\nCe lien expirera dans 1 heure.\n\nSi vous n'avez pas demandé cette réinitialisation, vous pouvez ignorer cet email en toute sécurité.\n\nCordialement,\nL'équipe Cart’All`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
              <h2 style="color: #333;">Réinitialisation de votre mot de passe</h2>
              <p>Bonjour,</p>
							<p>Vous avez demandé à réinitialiser votre mot de passe sur Cart’All.</p>
              <p>Pour créer un nouveau mot de passe, cliquez sur le bouton ci-dessous :</p>
              <div style="text-align: center; margin: 30px 0;">
                <a href="${url}" style="background-color: #0070f3; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block;">Réinitialiser mon mot de passe</a>
              </div>
              <p style="color: #666; font-size: 14px;">Ou copiez ce lien dans votre navigateur :</p>
              <p style="color: #0070f3; word-break: break-all; font-size: 14px;">${url}</p>
              <p style="color: #999; font-size: 12px; margin-top: 30px;">Ce lien expirera dans 1 heure.</p>
              <p style="color: #999; font-size: 12px;">Si vous n'avez pas demandé cette réinitialisation, vous pouvez ignorer cet email en toute sécurité. Votre mot de passe actuel reste inchangé.</p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
							<p style="color: #999; font-size: 12px; text-align: center;">L'équipe Cart’All</p>
            </div>
          `
        }).catch((error) => {
          console.error(
            "Erreur lors de l'envoi de l'email de réinitialisation:",
            error
          );
          // On ne révèle pas l'erreur pour des raisons de sécurité
        });

        console.log("🔗 Lien de réinitialisation:", url);

        return {
          success: true,
          message:
            "Si un compte existe avec cet email, vous recevrez un lien de réinitialisation.",
          // En développement, on peut retourner l'URL
          resetUrl: process.env.NODE_ENV === "development" ? url : undefined
        };
      } catch (error) {
        console.error("Erreur lors de la réinitialisation:", error);
        // Ne pas révéler l'erreur pour des raisons de sécurité
        return {
          success: true,
          message:
            "Si un compte existe avec cet email, vous recevrez un lien de réinitialisation."
        };
      }
    }),

  resetPassword: publicProcedure
    .input(
      z.object({
        token: z.string().min(1, "Token invalide"),
        password: z
          .string()
          .min(8, "Le mot de passe doit contenir au moins 8 caractères")
      })
    )
    .mutation(async ({ input }) => {
      try {
        const passwordHash = await hash(input.password);
        const result = await consumeTokenAndSetPassword(
          input.token,
          "RESET",
          passwordHash
        );

        if (!result) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Le lien de réinitialisation est invalide ou a expiré"
          });
        }

        return {
          success: true,
          message: "Votre mot de passe a été réinitialisé avec succès"
        };
      } catch (error) {
        // Si c'est déjà une TRPCError, la relancer
        if (error instanceof TRPCError) {
          throw error;
        }

        console.error(
          "Erreur lors de la réinitialisation du mot de passe:",
          error
        );
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Une erreur est survenue lors de la réinitialisation"
        });
      }
    }),

  verifyEmail: publicProcedure
    .input(
      z.object({
        token: z.string().min(1, "Token invalide")
      })
    )
    .mutation(async ({ input }) => {
      try {
        const result = await consumeEmailTokenAndVerifyEmail(input.token);

        if (!result) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Le lien de vérification est invalide ou a expiré"
          });
        }

        return {
          success: true,
          message: "Votre email a été vérifié avec succès",
          email: result.email
        };
      } catch (error) {
        // Si c'est déjà une TRPCError, la relancer
        if (error instanceof TRPCError) {
          throw error;
        }

        console.error("Erreur lors de la vérification de l'email:", error);
        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Une erreur est survenue lors de la vérification"
        });
      }
    })
});
