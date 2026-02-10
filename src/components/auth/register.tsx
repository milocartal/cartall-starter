"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Eye, EyeOff, Loader2, Mail } from "lucide-react";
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
import { signUpEmail } from "@/auth-client";

const formSchema = z
  .object({
    name: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? "Le nom est requis"
            : "Ce n'est pas une chaîne de caractères"
      })
      .min(2, "Le nom doit contenir au moins 2 caractères"),
    email: z
      .email({
        error: (issue) =>
          issue.input === undefined
            ? "L'email est requis"
            : "L'email doit être valide"
      })
      .min(1, "L'email est requis"),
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

export function RegisterForm() {
  const [isVisible, setIsVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [userEmail, setUserEmail] = useState("");

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: ""
    }
  });

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      const result = await signUpEmail({
        email: values.email,
        password: values.password,
        name: values.name
      });

      if (result.error) {
        toast.error("Erreur lors de l'inscription", {
          description:
            result.error.message ||
            "Une erreur est survenue lors de la création de votre compte."
        });
        return;
      }

      setUserEmail(values.email);
      setRegistrationSuccess(true);
      toast.success("Compte créé avec succès !", {
        description: "Veuillez vérifier votre email pour activer votre compte."
      });
    } catch (error) {
      console.error("Error during registration:", error);
      toast.error("Une erreur s'est produite", {
        description: "Impossible de créer votre compte. Veuillez réessayer."
      });
    }
  }

  const isLoading = form.formState.isSubmitting;

  // Affichage après inscription réussie
  if (registrationSuccess) {
    return (
      <div className="w-full space-y-6">
        {/* Success Header */}
        <div className="flex flex-col items-center space-y-4 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500 text-white shadow-lg">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-green-600">
            Compte créé avec succès !
          </h1>
          <p className="text-muted-foreground max-w-sm text-center">
            Un email de vérification a été envoyé à{" "}
            <span className="font-medium text-foreground">{userEmail}</span>
          </p>
        </div>

        {/* Instructions */}
        <div className="bg-card rounded-lg border p-8 shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center gap-3 text-primary">
              <Mail className="h-5 w-5" />
              <h2 className="font-semibold">Vérifiez votre boîte mail</h2>
            </div>
            <ol className="text-muted-foreground space-y-2 text-sm list-decimal list-inside">
              <li>Ouvrez l&apos;email que nous venons de vous envoyer</li>
              <li>Cliquez sur le lien de vérification</li>
              <li>Connectez-vous à votre compte</li>
            </ol>
            <p className="text-muted-foreground text-xs">
              Si vous ne voyez pas l&apos;email, vérifiez vos spams ou
              indésirables.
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
          <span className="text-3xl font-bold">C</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Créer un compte</h1>
        <p className="text-muted-foreground max-w-sm text-center">
          Rejoignez Cart’All et démarrez votre espace projet
        </p>
      </div>

      {/* Form */}
      <div className="bg-card rounded-lg border p-8 shadow-sm">
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          <FieldGroup>
            <Controller
              control={form.control}
              name="name"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="name">Nom complet</FieldLabel>
                  <Input
                    {...field}
                    aria-invalid={fieldState.invalid}
                    autoComplete="name"
                    disabled={isLoading}
                    id="name"
                    placeholder="Jean Dupont"
                    type="text"
                  />
                  {fieldState.invalid && (
                    <FieldError errors={[fieldState.error]} />
                  )}
                </Field>
              )}
            />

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

            <Controller
              control={form.control}
              name="password"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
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
                Création du compte...
              </>
            ) : (
              "Créer mon compte"
            )}
          </Button>
        </form>
      </div>

      {/* Footer */}
      <div className="text-muted-foreground text-center text-sm">
        <p>
          Vous avez déjà un compte ?{" "}
          <Link className="text-primary hover:underline" href="/login">
            Se connecter
          </Link>
        </p>
      </div>
    </div>
  );
}
