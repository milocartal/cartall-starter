"use client";

// Client-only authentication form.

import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient, signInEmail } from "@/auth-client";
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { loginSchema } from "@/modules/auth/schemas";

/**
 * Formulaire de connexion avec gestion des erreurs améliorée.
 * Affiche les erreurs de connexion de manière visible et intuitive.
 *
 * @returns {JSX.Element} Le formulaire de connexion
 */
export function LoginForm({
  callbackURL = "/app",
  socialProviders = [],
  passkeyEnabled = false
}: {
  callbackURL?: string;
  socialProviders?: Array<"github" | "google">;
  passkeyEnabled?: boolean;
}) {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: ""
    }
  });

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    setIsLoading(true);
    setLoginError(null); // Réinitialiser l'erreur

    try {
      sessionStorage.setItem("auth-callback-url", callbackURL);
      const result = await signInEmail({
        email: values.email,
        password: values.password,
        callbackURL
      });

      if (result?.error) {
        console.error("Sign-in error:", result.error);

        // Déterminer le message d'erreur approprié
        const errorMessage = result.error.message
          ?.toLowerCase()
          .includes("credential")
          ? "Email ou mot de passe incorrect. Veuillez vérifier vos informations."
          : result.error.message ||
            "Une erreur est survenue lors de la connexion";

        setLoginError(errorMessage);
        toast.error("Échec de la connexion");
      } else if (result?.data && "twoFactorRedirect" in result.data) {
        return;
      } else {
        toast.success("Connexion réussie !");
        router.push(callbackURL);
        router.refresh();
      }
    } catch (error) {
      console.error("Sign-in error:", error);
      setLoginError("Une erreur inattendue est survenue. Veuillez réessayer.");
      toast.error("Erreur de connexion");
    } finally {
      setIsLoading(false);
    }
  }

  async function signInWithPasskey() {
    setIsLoading(true);
    setLoginError(null);
    sessionStorage.setItem("auth-callback-url", callbackURL);
    const result = await authClient.signIn.passkey();
    setIsLoading(false);
    if (result.error) {
      setLoginError(
        result.error.message ?? "La connexion par passkey a échoué."
      );
      return;
    }
    router.push(callbackURL);
    router.refresh();
  }

  async function signInWithSocial(provider: "github" | "google") {
    setIsLoading(true);
    setLoginError(null);
    const result = await authClient.signIn.social({ provider, callbackURL });
    if (result.error) {
      setIsLoading(false);
      setLoginError(result.error.message ?? "La connexion OAuth a échoué.");
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col items-center space-y-2 text-center">
        <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg">
          <span className="text-3xl font-bold">C</span>
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          Bienvenue sur Cart’All
        </h1>
        <p className="text-muted-foreground max-w-sm text-center">
          Connectez-vous pour accéder à votre CRM personnel
        </p>
      </div>

      {/* Form */}
      <div className="bg-card rounded-lg border p-8 shadow-sm">
        {(socialProviders.length > 0 || passkeyEnabled) && (
          <div className="mb-6 space-y-3">
            {socialProviders.map((provider) => (
              <Button
                className="w-full"
                disabled={isLoading}
                key={provider}
                onClick={() => signInWithSocial(provider)}
                type="button"
                variant="outline"
              >
                Continuer avec {provider === "github" ? "GitHub" : "Google"}
              </Button>
            ))}
            {passkeyEnabled && (
              <Button
                className="w-full"
                disabled={isLoading}
                onClick={signInWithPasskey}
                type="button"
                variant="outline"
              >
                Se connecter avec une passkey
              </Button>
            )}
            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="bg-border h-px flex-1" />
              <span className="text-muted-foreground text-xs">ou</span>
              <span className="bg-border h-px flex-1" />
            </div>
          </div>
        )}
        <form className="space-y-4" onSubmit={form.handleSubmit(onSubmit)}>
          {/* Alert d'erreur */}
          {loginError && (
            <Alert
              variant="destructive"
              className="animate-in fade-in slide-in-from-top-2"
            >
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="ml-2">{loginError}</AlertDescription>
            </Alert>
          )}
          <FieldGroup>
            <Controller
              control={form.control}
              name="email"
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="email">Adresse email</FieldLabel>
                  <Input
                    {...field}
                    aria-invalid={fieldState.invalid || !!loginError}
                    autoComplete="email"
                    disabled={isLoading}
                    id="email"
                    placeholder="nom@exemple.com"
                    type="email"
                    className={loginError ? "border-destructive" : ""}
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
                  <div className="flex items-center justify-between">
                    <FieldLabel htmlFor="password">Mot de passe</FieldLabel>
                    <Link
                      className="text-primary text-sm hover:underline"
                      href="/forgot-password"
                    >
                      Mot de passe oublié ?
                    </Link>
                  </div>
                  <div className="relative">
                    <Input
                      {...field}
                      aria-invalid={fieldState.invalid || !!loginError}
                      autoComplete="current-password"
                      className={`pr-10 ${loginError ? "border-destructive" : ""}`}
                      disabled={isLoading}
                      id="password"
                      placeholder="••••••••"
                      type={isVisible ? "text" : "password"}
                    />
                    <button
                      className="text-muted-foreground hover:text-foreground absolute top-1/2 right-3 -translate-y-1/2"
                      disabled={isLoading}
                      onClick={() => setIsVisible(!isVisible)}
                      aria-label={
                        isVisible
                          ? "Masquer le mot de passe"
                          : "Afficher le mot de passe"
                      }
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
                Connexion en cours...
              </>
            ) : (
              "Se connecter"
            )}
          </Button>
        </form>
      </div>

      {/* Footer */}
      <div className="text-muted-foreground text-center text-sm">
        <p>
          Vous n&apos;avez pas de compte ?{" "}
          <Link
            className="text-primary hover:underline"
            href={`/register?callbackURL=${encodeURIComponent(callbackURL)}`}
          >
            Créer un compte
          </Link>
        </p>
      </div>
    </div>
  );
}
