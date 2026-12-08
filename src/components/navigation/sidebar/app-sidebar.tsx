"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import { isGlobalAdmin } from "@/modules/auth/permissions";
import { OrganizationSwitcher } from "@/modules/organizations/components/organization-switcher";
import { getAppNavigation } from "@/config/navigation";

/**
 * Configuration des liens de navigation pour la sidebar de l'application.
 * Organisés en groupes logiques pour une meilleure structure.
 */
interface AppNavbarProps {
  readonly session: Session | null;
  readonly billingEnabled?: boolean;
}

export const AppNavbar = ({
  session,
  billingEnabled = false
}: AppNavbarProps) => {
  const links: ExclusiveNavLink[][] = getAppNavigation(
    isGlobalAdmin(session?.user.role),
    billingEnabled
  );
  return (
    <NavbarBase
      links={links}
      session={session}
      basePage="/app"
      footerContent={<OrganizationSwitcher />}
    />
  );
};

export const AppSidebar = AppNavbar;
