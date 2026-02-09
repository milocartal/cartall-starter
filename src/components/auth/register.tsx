"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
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
import { api } from "@/trpc/react";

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
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);

  const registerMutation = api.auth.register.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);

      // En développement, afficher le lien de vérification
      if (data.verificationUrl) {
        toast.info("Lien de vérification disponible dans la console", {
          duration: 5000
        });
        console.log("🔗 Lien de vérification:", data.verificationUrl);
      }

      // Rediriger vers la page de login
      router.push("/login");
    },
    onError: (error) => {
      toast.error(
        error.message || "Une erreur est survenue lors de l'inscription"
      );
    }
  });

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
    await registerMutation.mutateAsync({
      name: values.name,
      email: values.email,
      password: values.password
    });
  }

  const isLoading = registerMutation.isPending;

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
