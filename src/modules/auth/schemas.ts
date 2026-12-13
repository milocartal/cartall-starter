import { z } from "zod";

export const emailSchema = z.email("L'adresse email doit être valide.");

export const newPasswordSchema = z
  .string()
  .min(12, "Le mot de passe doit contenir au moins 12 caractères.")
  .max(128, "Le mot de passe ne peut pas dépasser 128 caractères.");

export const loginSchema = z.object({
  email: emailSchema,
  // Existing accounts can predate the current creation policy.
  password: z.string().min(1, "Le mot de passe est requis.")
});

export const emailFormSchema = z.object({ email: emailSchema });

export const passwordConfirmationSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Veuillez confirmer le mot de passe.")
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"]
  });

export const registrationSchema = passwordConfirmationSchema.safeExtend({
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(100, "Le nom ne peut pas dépasser 100 caractères."),
  email: emailSchema
});

export const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Le nom doit contenir au moins 2 caractères.")
    .max(100, "Le nom ne peut pas dépasser 100 caractères.")
});

export const changeEmailSchema = z.object({ newEmail: emailSchema });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Le mot de passe actuel est requis."),
    newPassword: newPasswordSchema,
    confirmPassword: z.string().min(1, "Veuillez confirmer le mot de passe.")
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"]
  });

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Le mot de passe est requis.")
});

export const preferencesSchema = z.object({
  theme: z.enum(["light", "dark", "system"]),
  locale: z.enum(["fr-FR", "en-US"])
});
