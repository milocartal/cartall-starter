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
}

export const AppNavbar = ({ session }: AppNavbarProps) => {
  const links: ExclusiveNavLink[][] = getAppNavigation(
    isGlobalAdmin(session?.user.role)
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
