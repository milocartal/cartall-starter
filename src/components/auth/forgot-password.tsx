"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import Link from "next/link";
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
import { requestPasswordReset } from "@/auth-client";

const formSchema = z.object({
  email: z
    .email({
      error: (issue) =>
        issue.input === undefined
          ? "L'email est requis"
          : "L'email doit être valide"
    })
    .min(1, "L'email est requis")
});

export function ForgotPasswordForm() {
  const [emailSent, setEmailSent] = useState(false);
  const [sentEmail, setSentEmail] = useState("");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: ""
    }
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const result = await requestPasswordReset(values.email);

      if (result.error) {
        toast.error("Erreur lors de l'envoi", {
          description:
            result.error.message ||
            "Impossible d'envoyer l'email de réinitialisation."
        });
        return;
      }

      setSentEmail(values.email);
      setEmailSent(true);
      toast.success("Email envoyé !", {
        description:
          "Vérifiez votre boîte de réception pour réinitialiser votre mot de passe."
      });
    } catch (error) {
      console.error("Error sending password reset email:", error);
      toast.error("Une erreur s'est produite", {
        description:
          "Impossible d'envoyer l'email de réinitialisation. Veuillez réessayer."
      });
    }
  }

  const isLoading = form.formState.isSubmitting;

  // Affichage après envoi réussi
  if (emailSent) {
    return (
      <div className="w-full space-y-6">
        {/* Success Header */}
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500 text-white shadow-lg">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-green-600">
            Email envoyé !
          </h1>
          <p className="text-muted-foreground max-w-sm text-center">
            Un email de réinitialisation a été envoyé à{" "}
            <span className="text-foreground font-medium">{sentEmail}</span>
          </p>
        </div>

        {/* Instructions */}
        <div className="bg-card rounded-lg border p-8 shadow-sm">
          <div className="space-y-4">
            <h2 className="font-semibold">Prochaines étapes :</h2>
            <ol className="text-muted-foreground list-inside list-decimal space-y-2 text-sm">
              <li>Vérifiez votre boîte de réception</li>
              <li>Cliquez sur le lien dans l&apos;email</li>
              <li>Créez un nouveau mot de passe</li>
            </ol>
            <p className="text-muted-foreground text-xs">
              Si vous ne voyez pas l&apos;email, vérifiez vos spams ou{" "}
              <button
                className="text-primary hover:underline"
                onClick={() => {
                  setEmailSent(false);
                  form.reset();
                }}
              >
                réessayez
              </button>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-muted-foreground text-center text-sm">
          <Link className="text-primary hover:underline" href="/login">
            Retour à la connexion
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col items-center space-y-2 text-center">
        <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg">
          <Mail className="h-8 w-8" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          Mot de passe oublié ?
        </h1>
        <p className="text-muted-foreground max-w-sm text-center">
          réinitialiser votre mot de passe
        </p>
      </div>

      {/* Form */}
      <div className="bg-card rounded-lg border p-8 shadow-sm">
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="email"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="email">Adresse email</FieldLabel>
                  <Input
                    {...field}
                    aria-invalid={fieldState.invalid}
                    autoComplete="email"
                    disabled={isLoading}
                    id="email"
                    placeholder="nom@exemple.com"
                    type="email"
                  />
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
                Envoi en cours...
              </>
            ) : (
              "Envoyer le lien"
            )}
          </Button>
        </form>
      </div>

      {/* Footer */}
      <div className="text-muted-foreground text-center text-sm">
        <p>
          Vous vous souvenez de votre mot de passe ?{" "}
          <Link className="text-primary hover:underline" href="/login">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
