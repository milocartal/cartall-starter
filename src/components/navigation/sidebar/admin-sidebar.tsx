"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import {
  Blocks,
  FileSearch,
  FolderKanban,
  LayoutDashboard,
  LifeBuoy,
  Users
} from "lucide-react";

const links: ExclusiveNavLink[][] = [
  [
    { title: "Overview", href: "/admin", icon: LayoutDashboard },
    { title: "Utilisateurs", href: "/admin/users", icon: Users },
    { title: "Projets", href: "/admin/projects", icon: FolderKanban }
  ],
  [
    { title: "Modules", href: "/admin/modules", icon: Blocks },
    { title: "Audit logs", href: "/admin/audit-logs", icon: FileSearch }
  ],
  [{ title: "Support", href: "/admin/support", icon: LifeBuoy }]
];

interface AdminNavbarProps {
  readonly session: Session | null;
}

export const AdminNavbar = ({ session }: AdminNavbarProps) => {
  return <NavbarBase links={links} session={session} basePage="/admin" />;
};
