import { type Metadata } from "next";
import { unauthorized } from "next/navigation";
import { AppSidebar } from "@/components/navigation";
import { AppShell } from "@/components/design-system";

import { getSession } from "@/auth";
import { env } from "@/env";

export const metadata: Metadata = {
  title: "Admin - Cart'All Starter",
  description: "Admin panel for Cart'All Starter",
  icons: [{ rel: "icon", url: "/favicon.ico" }]
};

export default async function AppLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();

  if (!session) {
    unauthorized();
  }

  return (
    <AppShell
      sidebar={
        <AppSidebar
          session={session}
          billingEnabled={env.BILLING_PROVIDER === "stripe"}
        />
      }
    >
      {children}
    </AppShell>
  );
}
