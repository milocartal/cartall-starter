"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import {
  BookOpen,
  LayoutDashboard,
  LifeBuoy,
  PanelTop,
  Settings,
  User,
  Users
} from "lucide-react";

/**
 * Configuration des liens de navigation pour la sidebar de l'application.
 * Organisés en groupes logiques pour une meilleure structure.
 */
const links: ExclusiveNavLink[][] = [
  [
    {
      title: "Dashboard",
      href: "/app",
      icon: LayoutDashboard,
      alwaysInActive: true
    },
    { title: "Articles", href: "/app/articles", icon: BookOpen }
  ],
  [
    { title: "Utilisateurs", href: "/app/users", icon: Users },
    { title: "Profil", href: "/app/profile", icon: User }
  ],
  [
    { title: "Paramètres", href: "/app/settings", icon: Settings },
    { title: "Support", href: "/app/support", icon: LifeBuoy }
  ],
  [
    {
      title: "Retour au site",
      href: "/",
      icon: PanelTop,
      alwaysInActive: true
    }
  ]
];

interface AppNavbarProps {
  readonly session: Session | null;
}

export const AppNavbar = ({ session }: AppNavbarProps) => {
  return <NavbarBase links={links} session={session} basePage="/app" />;
};
