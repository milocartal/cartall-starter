"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Eye, EyeOff, Loader2, Lock } from "lucide-react";
import { Link } from "@/components/ui/link";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

import { resetPassword } from "@/auth-client";

const formSchema = z
  .object({
    password: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? "Le mot de passe est requis"
            : "Ce n'est pas une chaîne de caractères"
      })
      .min(8, "Le mot de passe doit contenir au moins 8 caractères"),
    confirmPassword: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? "Veuillez confirmer le mot de passe"
            : "Ce n'est pas une chaîne de caractères"
      })
      .min(1, "Veuillez confirmer le mot de passe")
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"]
  });

interface ResetPasswordFormProps {
  token: string;
}

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      password: "",
      confirmPassword: ""
    }
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const result = await resetPassword({
        token,
        newPassword: values.password
      });

      if (result.error) {
        toast.error("Erreur de réinitialisation", {
          description:
            result.error.message || "Le lien est invalide ou a expiré."
        });
        return;
      }

      setResetSuccess(true);
      toast.success("Mot de passe réinitialisé !", {
        description: "Vous allez être redirigé vers la page de connexion..."
      });

      setTimeout(() => {
        router.push("/login");
      }, 3000);
    } catch (error) {
      console.error("Error resetting password:", error);
      toast.error("Une erreur s'est produite", {
        description:
          "Impossible de réinitialiser votre mot de passe. Veuillez réessayer."
      });
    }
  }

  const isLoading = form.formState.isSubmitting;

  // Affichage après réinitialisation réussie
  if (resetSuccess) {
    return (
      <div className="w-full space-y-6">
        {/* Success Header */}
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500 text-white shadow-lg">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-green-600">
            Mot de passe réinitialisé !
          </h1>
          <p className="text-muted-foreground max-w-sm text-center">
            Votre mot de passe a été modifié avec succès. Vous allez être
            redirigé vers la page de connexion...
          </p>
        </div>

        {/* Success Card */}
        <div className="bg-card rounded-lg border p-8 shadow-sm">
          <div className="space-y-4 text-center">
            <p className="text-muted-foreground text-sm">
              Vous pouvez maintenant vous connecter avec votre nouveau mot de
              passe.
            </p>

            <Link href="/login" size={"lg"} className="w-full">
              Se connecter maintenant
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col items-center space-y-2 text-center">
        <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg">
          <Lock className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          Nouveau mot de passe
        </h1>
        <p className="text-muted-foreground">
          Choisissez un nouveau mot de passe sécurisé
        </p>
      </div>

      {/* Form */}
      <div className="bg-card rounded-lg border p-8 shadow-sm">
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="password"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="password">
                    Nouveau mot de passe
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      {...field}
                      aria-invalid={fieldState.invalid}
                      autoComplete="new-password"
                      className="pr-10"
                      disabled={isLoading}
                      id="password"
                      placeholder="••••••••"
                      type={isVisible ? "text" : "password"}
                    />
                    <button
                      className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                      disabled={isLoading}
                      onClick={() => setIsVisible(!isVisible)}
                      tabIndex={-1}
                      type="button"
                    >
                      {isVisible ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

            <Controller
              control={form.control}
              name="confirmPassword"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="confirmPassword">
                    Confirmer le mot de passe
                  </FieldLabel>
                  <div className="relative">
                    <Input
                      {...field}
                      aria-invalid={fieldState.invalid}
                      autoComplete="new-password"
                      className="pr-10"
                      disabled={isLoading}
                      id="confirmPassword"
                      placeholder="••••••••"
                      type={isConfirmVisible ? "text" : "password"}
                    />
                    <button
                      className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                      disabled={isLoading}
                      onClick={() => setIsConfirmVisible(!isConfirmVisible)}
                      tabIndex={-1}
                      type="button"
                    >
                      {isConfirmVisible ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />
          </FieldGroup>

          <Button
            className="w-full"
            disabled={isLoading}
            size="lg"
            type="submit"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Réinitialisation...
              </>
            ) : (
              "Réinitialiser le mot de passe"
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
