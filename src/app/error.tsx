"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertCircle, Home, RefreshCcw } from "lucide-react";

export default function Error({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log l'erreur dans un service de monitoring en production
    console.error("Application error:", error);
  }, [error]);

  return (
    <div className="from-background via-background to-muted/20 flex min-h-screen w-full items-center justify-center bg-linear-to-br p-4">
      <div className="w-full max-w-2xl text-center">
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="bg-destructive/20 absolute inset-0 animate-pulse rounded-full blur-3xl" />
            <div className="bg-destructive/10 relative flex h-32 w-32 items-center justify-center rounded-full backdrop-blur-sm">
              <AlertCircle className="text-destructive h-16 w-16" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tight">
            Une erreur est survenue
          </h1>
          <p className="text-muted-foreground mx-auto max-w-md text-lg">
            Oups ! Quelque chose s&apos;est mal passé. Ne vous inquiétez pas,
            notre équipe a été notifiée.
          </p>
        </div>

        {process.env.NODE_ENV === "development" && error.message && (
          <div className="bg-destructive/10 border-destructive/20 mx-auto mt-6 max-w-xl rounded-lg border p-4 text-left">
            <p className="text-destructive font-mono text-sm wrap-break-word">
              {error.message}
            </p>
            {error.digest && (
              <p className="text-muted-foreground mt-2 text-xs">
                Error ID: {error.digest}
              </p>
            )}
          </div>
        )}

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button onClick={reset} size="lg">
            <RefreshCcw className="mr-2 h-5 w-5" />
            Réessayer
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/">
              <Home className="mr-2 h-5 w-5" />
              Retour à l&apos;accueil
            </Link>
          </Button>
        </div>

        <div className="mt-12">
          <p className="text-muted-foreground text-sm">
            Si le problème persiste, veuillez{" "}
            <Link
              href="/contact"
              className="text-primary font-medium hover:underline"
            >
              contacter le support
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
