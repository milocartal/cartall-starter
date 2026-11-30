import Link from "next/link";
import { forbidden, unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { isGlobalAdmin } from "@/modules/auth/permissions";

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) unauthorized();
  if (!isGlobalAdmin(session.user.role)) forbidden();

  return (
    <div className="min-h-screen">
      <header className="border-b">
        <nav className="mx-auto flex max-w-6xl items-center gap-6 px-6 py-4 text-sm">
          <Link href="/admin" className="font-semibold">
            Administration
          </Link>
          <Link
            href="/admin/users"
            className="text-muted-foreground hover:text-foreground"
          >
            Utilisateurs
          </Link>
          <Link
            href="/admin/organizations"
            className="text-muted-foreground hover:text-foreground"
          >
            Organisations
          </Link>
          <Link
            href="/admin/audit-logs"
            className="text-muted-foreground hover:text-foreground"
          >
            Journal d&apos;activité
          </Link>
          <Link
            href="/app"
            className="text-muted-foreground hover:text-foreground ml-auto"
          >
            Retour à l&apos;application
          </Link>
        </nav>
      </header>
      {children}
    </div>
  );
}
