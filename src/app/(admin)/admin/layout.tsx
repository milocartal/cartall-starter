import { forbidden, unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { isGlobalAdmin } from "@/modules/auth/permissions";
import { AdminNavbar } from "@/components/navigation";
import { AppShell } from "@/components/design-system";

export default async function AdminLayout({
  children
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  if (!session) unauthorized();
  if (!isGlobalAdmin(session.user.role)) forbidden();

  return (
    <AppShell sidebar={<AdminNavbar session={session} />}>{children}</AppShell>
  );
}
