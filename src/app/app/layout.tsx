import { type Metadata } from "next";
import { unauthorized } from "next/navigation";
import { Fragment } from "react";
import { AppNavbar } from "@/components/navigation";

import { getSession } from "@/auth";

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
    <Fragment>
      <AppNavbar session={session} />

      <div className="relative max-h-screen min-h-screen w-full overflow-y-auto">
        {children}
      </div>
    </Fragment>
  );
}
