"use client";

// Client-only authentication flow.

import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { verifyEmail } from "@/auth-client";

interface VerifyEmailContentProps {
  token: string;
}

export function VerifyEmailContent({ token }: VerifyEmailContentProps) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "success" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState<string>("");

  useEffect(() => {
    const verifyEmailToken = async () => {
      try {
        setStatus("loading");
        const result = await verifyEmail(token);

        if (result.error) {
          setStatus("error");
          setErrorMessage(
            result.error.message ||
              "Le lien de vérification est invalide ou a expiré."
          );
          toast.error("Échec de la vérification", {
            description:
              result.error.message || "Le lien est invalide ou a expiré."
          });
          return;
        }

        setStatus("success");
        toast.success("Email vérifié avec succès !", {
          description: "Vous allez être redirigé vers la page de connexion..."
        });

        setTimeout(() => {
          router.push("/login");
        }, 2000);
      } catch (error) {
        console.error("Error verifying email:", error);
        setStatus("error");
        const message =
          "Une erreur inattendue s'est produite lors de la vérification.";
        setErrorMessage(message);
        toast.error("Erreur de vérification", {
          description: message
        });
      }
    };

    if (token) {
      verifyEmailToken();
    }
  }, [token, router]);

  return (
    <div className="w-full space-y-6">
      {/* Status Icon */}
      <div className="flex flex-col items-center space-y-4 text-center">
        {status === "loading" && (
          <>
            <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight">
              Vérification en cours...
            </h1>
            <p className="text-muted-foreground max-w-sm text-center">
              Nous vérifions votre adresse email
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-green-500 text-white shadow-lg">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-green-600">
              Email vérifié !
            </h1>
            <p className="text-muted-foreground max-w-sm text-center">
              Votre adresse email a été vérifiée avec succès. Vous allez être
              redirigé vers la page de connexion...
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500 text-white shadow-lg">
              <XCircle className="h-8 w-8" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-red-600">
              Erreur de vérification
            </h1>
            <p className="text-muted-foreground max-w-sm text-center">
              {errorMessage ||
                "Le lien de vérification est invalide ou a expiré."}
            </p>
          </>
        )}
      </div>

      {/* Actions */}
      {status === "error" && (
        <div className="bg-card rounded-lg border p-8 shadow-sm">
          <div className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Si vous n&apos;avez pas reçu d&apos;email de vérification ou si le
              lien a expiré, vous pouvez créer un nouveau compte ou contacter le
              support.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button asChild className="flex-1">
                <Link href="/register">Créer un nouveau compte</Link>
              </Button>
              <Button asChild className="flex-1" variant="outline">
                <Link href="/login">Retour à la connexion</Link>
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
