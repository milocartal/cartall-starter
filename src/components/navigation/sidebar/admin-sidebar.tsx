"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import {
  Building2,
  FileSearch,
  LayoutDashboard,
  PanelTop,
  Users
} from "lucide-react";

const links: ExclusiveNavLink[][] = [
  [
    { title: "Overview", href: "/admin", icon: LayoutDashboard },
    { title: "Utilisateurs", href: "/admin/users", icon: Users },
    { title: "Organisations", href: "/admin/organizations", icon: Building2 }
  ],
  [{ title: "Journal", href: "/admin/audit-logs", icon: FileSearch }],
  [{ title: "Application", href: "/app", icon: PanelTop }]
];

interface AdminNavbarProps {
  readonly session: Session | null;
}

export const AdminNavbar = ({ session }: AdminNavbarProps) => {
  return <NavbarBase links={links} session={session} basePage="/admin" />;
};
