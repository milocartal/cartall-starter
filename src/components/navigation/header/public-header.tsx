"use client";
import type { Session } from "@/auth-client";
import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

interface PublicHeaderProps {
  readonly session: Session | null;
}

export const PublicHeader: React.FC<PublicHeaderProps> = ({ session }) => {
  return (
    <header className="bg-background/80 border-b backdrop-blur">
      <div className="container mx-auto flex items-center justify-between px-4 py-4">
        <Link className="text-lg font-semibold" href="/">
          Cart’All
        </Link>
        <nav className="text-muted-foreground hidden items-center gap-6 text-sm md:flex">
          <Link className="hover:text-foreground transition" href="/tools">
            Outils
          </Link>
          <Link className="hover:text-foreground transition" href="/pricing">
            Tarifs
          </Link>
          <Link className="hover:text-foreground transition" href="/docs">
            Docs
          </Link>
          <Link className="hover:text-foreground transition" href="/about">
            À propos
          </Link>
          <Link className="hover:text-foreground transition" href="/contact">
            Contact
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle persist={Boolean(session)} />
          {session ? (
            <>
              <Link
                className="border-input hover:bg-muted hidden rounded-full border px-4 py-2 text-sm font-semibold transition md:inline-flex"
                href="/logout"
              >
                Se déconnecter
              </Link>
              <Link
                className="border-input hover:bg-muted hidden rounded-full border px-4 py-2 text-sm font-semibold transition md:inline-flex"
                href="/app"
              >
                Accéder à mon espace
              </Link>
            </>
          ) : (
            <>
              {" "}
              <Link
                className="border-input hover:bg-muted hidden rounded-full border px-4 py-2 text-sm font-semibold transition md:inline-flex"
                href="/login"
              >
                Se connecter
              </Link>
              <Link
                className="bg-primary text-primary-foreground rounded-full px-4 py-2 text-sm font-semibold transition hover:opacity-90"
                href="/register"
              >
                Créer mon espace
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
