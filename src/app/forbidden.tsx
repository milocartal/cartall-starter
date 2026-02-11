import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ShieldX, Home, ArrowLeft } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accès interdit",
  description:
    "Vous n'avez pas les permissions nécessaires pour accéder à cette page"
};

export default function ForbiddenPage() {
  return (
    <div className="from-background via-background to-muted/20 flex min-h-screen items-center justify-center bg-linear-to-br p-4 w-full">
      <div className="w-full max-w-2xl text-center">
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="absolute inset-0 animate-pulse rounded-full bg-red-500/20 blur-3xl" />
            <div className="relative flex h-32 w-32 items-center justify-center rounded-full bg-red-500/10 backdrop-blur-sm">
              <ShieldX className="h-16 w-16 text-red-600 dark:text-red-500" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-7xl font-bold tracking-tight">403</h1>
          <h2 className="text-3xl font-semibold">Accès interdit</h2>
          <p className="text-muted-foreground mx-auto max-w-md text-lg">
            Vous n&apos;avez pas les permissions nécessaires pour accéder à
            cette page. Si vous pensez que c&apos;est une erreur, contactez un
            administrateur.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/">
              <Home className="mr-2 h-5 w-5" />
              Retour à l&apos;accueil
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="javascript:history.back()">
              <ArrowLeft className="mr-2 h-5 w-5" />
              Page précédente
            </Link>
          </Button>
        </div>

        <div className="mt-12">
          <p className="text-muted-foreground text-sm">
            Besoin d&apos;aide ?{" "}
            <Link
              href="/contact"
              className="text-primary font-medium hover:underline"
            >
              Contactez le support
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
