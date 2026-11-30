"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import { adminNavigation } from "@/config/navigation";

const links: ExclusiveNavLink[][] = adminNavigation;

interface AdminNavbarProps {
  readonly session: Session | null;
}

export const AdminNavbar = ({ session }: AdminNavbarProps) => {
  return <NavbarBase links={links} session={session} basePage="/admin" />;
};
