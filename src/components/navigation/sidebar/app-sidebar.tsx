"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import {
  CalendarClock,
  CreditCard,
  FileOutput,
  FileText,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Settings,
  Users
} from "lucide-react";

const links: ExclusiveNavLink[][] = [
  [
    { title: "Dashboard", href: "/app", icon: LayoutDashboard },
    { title: "Projets", href: "/app/projects", icon: FolderKanban }
  ],
  [
    { title: "Kin", href: "/app/kin", icon: Users },
    { title: "Parley", href: "/app/parley", icon: CalendarClock },
    { title: "Formoon", href: "/app/formoon", icon: FileText },
    { title: "Barrel Papers", href: "/app/barrel-papers", icon: FileOutput }
  ],
  [
    { title: "Paramètres", href: "/app/settings", icon: Settings },
    { title: "Billing", href: "/app/billing", icon: CreditCard },
    { title: "Support", href: "/app/support", icon: LifeBuoy }
  ]
];

interface AppNavbarProps {
  readonly session: Session | null;
}

export const AppNavbar = ({ session }: AppNavbarProps) => {
  return <NavbarBase links={links} session={session} basePage="/app" />;
};
