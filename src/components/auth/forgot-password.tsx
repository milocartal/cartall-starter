"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";
import Link from "next/link";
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
import { api } from "@/trpc/react";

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
  const forgotPasswordMutation = api.auth.forgotPassword.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);

      // En développement, afficher le lien de réinitialisation
      if (data.resetUrl) {
        toast.info("Lien de réinitialisation disponible dans la console", {
          duration: 5000
        });
        console.log("🔗 Lien de réinitialisation:", data.resetUrl);
      }
    },
    onError: (error) => {
      toast.error(error.message || "Une erreur est survenue");
    }
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: ""
    }
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    await forgotPasswordMutation.mutateAsync(values);
  }

  const isLoading = forgotPasswordMutation.isPending;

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
