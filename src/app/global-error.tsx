"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AlertTriangle } from "lucide-react";

export default function GlobalError({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global application error:", error);
  }, [error]);

  return (
    <html lang="fr">
      <body>
        <div className="flex min-h-screen w-full items-center justify-center bg-linear-to-br from-slate-950 via-slate-900 to-slate-950 p-4">
          <div className="w-full max-w-2xl text-center">
            <div className="mb-8 flex justify-center">
              <div className="relative">
                <div className="absolute inset-0 animate-pulse rounded-full bg-red-500/20 blur-3xl" />
                <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-red-500/10 backdrop-blur-sm">
                  <AlertTriangle className="h-16 w-16 text-red-500" />
                </div>
              </div>
            </div>

            <div className="space-y-4 text-white">
              <h1 className="text-4xl font-bold tracking-tight">
                Erreur critique
              </h1>
              <p className="mx-auto max-w-md text-lg text-slate-300">
                Une erreur critique s&apos;est produite. Veuillez rafraîchir la
                page ou réessayer plus tard.
              </p>
            </div>

            {process.env.NODE_ENV === "development" && error.message && (
              <div className="mx-auto mt-6 max-w-xl rounded-lg border border-red-500/20 bg-red-500/10 p-4 text-left backdrop-blur-sm">
                <p className="font-mono text-sm wrap-break-word text-red-400">
                  {error.message}
                </p>
                {error.digest && (
                  <p className="mt-2 text-xs text-slate-400">
                    Error ID: {error.digest}
                  </p>
                )}
              </div>
            )}

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
              <Button
                onClick={reset}
                size="lg"
                className="bg-red-600 hover:bg-red-700"
              >
                Rafraîchir la page
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/">Retour à l&apos;accueil</Link>
              </Button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
