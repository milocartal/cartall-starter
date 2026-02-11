import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FileQuestion, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="from-background via-background to-muted/20 flex min-h-screen items-center justify-center bg-linear-to-br p-4 w-full">
      <div className="w-full max-w-2xl text-center">
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div className="bg-primary/20 absolute inset-0 animate-pulse rounded-full blur-3xl" />
            <div className="bg-primary/10 relative flex h-32 w-32 items-center justify-center rounded-full backdrop-blur-sm">
              <FileQuestion className="text-primary h-16 w-16" />
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h1 className="text-7xl font-bold tracking-tight">404</h1>
          <h2 className="text-3xl font-semibold">Page introuvable</h2>
          <p className="text-muted-foreground mx-auto max-w-md text-lg">
            Désolé, nous ne trouvons pas la page que vous recherchez. Elle a
            peut-être été déplacée ou supprimée.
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
            Si vous pensez qu&apos;il s&apos;agit d&apos;une erreur, veuillez{" "}
            <Link
              href="/contact"
              className="text-primary font-medium hover:underline"
            >
              nous contacter
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
