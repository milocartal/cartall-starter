"use client";
import Link from "next/link";

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-background border-t">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* À propos */}
          <div>
            <h3 className="mb-4 text-lg font-semibold">Cart&apos;All</h3>
            <p className="text-muted-foreground text-sm">
              Suite d’outils métiers modulaires, sobres et utiles, pensée pour
              les petites structures.
            </p>
          </div>

          {/* Liens légaux */}
          <div>
            <h3 className="mb-4 text-lg font-semibold">Informations légales</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  href="/legal/privacy"
                >
                  Politique de confidentialité
                </Link>
              </li>
              <li>
                <Link
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  href="/legal/terms"
                >
                  Conditions d&apos;utilisation
                </Link>
              </li>
              <li>
                <Link
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  href="/legal/cookies"
                >
                  Cookies
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="mb-4 text-lg font-semibold">Contact</h3>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  href="/contact"
                >
                  Contact & support
                </Link>
              </li>
              <li>
                <a
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  href="mailto:contact@cart-all.com"
                >
                  contact@cart-all.com
                </a>
              </li>
              <li>
                <Link
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  href="/status"
                >
                  Statut du service
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Copyright */}
        <div className="mt-8 border-t pt-8 text-center">
          <p className="text-muted-foreground text-sm">
            © {currentYear} Cart’All. Tous droits réservés. Créé par{" "}
            <a
              className="hover:text-foreground transition-colors"
              href="https://milocartal.com"
              rel="noopener noreferrer"
              target="_blank"
            >
              Milo Cartal
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
