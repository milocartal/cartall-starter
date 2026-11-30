"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import {
  BookOpen,
  LayoutDashboard,
  PanelTop,
  Settings,
  ShieldCheck
} from "lucide-react";
import { isGlobalAdmin } from "@/modules/auth/permissions";
import { OrganizationSwitcher } from "@/modules/organizations/components/organization-switcher";

/**
 * Configuration des liens de navigation pour la sidebar de l'application.
 * Organisés en groupes logiques pour une meilleure structure.
 */
interface AppNavbarProps {
  readonly session: Session | null;
}

export const AppNavbar = ({ session }: AppNavbarProps) => {
  const links: ExclusiveNavLink[][] = [
    [
      {
        title: "Dashboard",
        href: "/app",
        icon: LayoutDashboard,
        alwaysInActive: true
      },
      { title: "Articles", href: "/app/articles", icon: BookOpen },
      { title: "Organisations", href: "/app/organizations", icon: PanelTop },
      { title: "Paramètres", href: "/app/settings", icon: Settings }
    ],
    ...(isGlobalAdmin(session?.user.role)
      ? [[{ title: "Administration", href: "/admin", icon: ShieldCheck }]]
      : []),
    [
      {
        title: "Retour au site",
        href: "/",
        icon: PanelTop,
        alwaysInActive: true
      }
    ]
  ];
  return (
    <NavbarBase
      links={links}
      session={session}
      basePage="/app"
      footerContent={<OrganizationSwitcher />}
    />
  );
};
