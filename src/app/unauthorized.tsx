import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShieldAlert, Home, LogIn } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accès non autorisé",
  description: "Vous devez être connecté pour accéder à cette page"
};

export default function UnauthorizedPage() {
  return (
    <div className="from-background via-background to-muted/20 flex min-h-screen w-full items-center justify-center bg-linear-to-br p-4">
      <div className="w-full max-w-2xl text-center">
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 animate-pulse rounded-full bg-amber-500/20 blur-3xl" />
            <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-amber-500/10 backdrop-blur-sm">
              <ShieldAlert className="h-16 w-16 text-amber-600 dark:text-amber-500" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-7xl font-bold tracking-tight">401</h1>
          <h2 className="text-3xl font-semibold">Accès non autorisé</h2>
          <p className="text-muted-foreground mx-auto max-w-md text-lg">
            Vous devez être connecté pour accéder à cette page. Veuillez vous
            connecter pour continuer.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/login">
              <LogIn className="mr-2 h-5 w-5" />
              Se connecter
            </Link>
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
            Vous n&apos;avez pas de compte ?{" "}
            <Link
              href="/contact"
              className="text-primary font-medium hover:underline"
            >
              Contactez-nous
            </Link>{" "}
            pour demander un accès.
          </p>
        </div>
      </div>
    </div>
  );
}
