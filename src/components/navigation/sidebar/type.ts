import type { LucideIcon } from "lucide-react";

interface NavLink {
  title: string;
  label?: string;
  href?: string;
  icon: LucideIcon;
  children?: NavLinkChildren[];
  alwaysInActive?: boolean;
}

interface NavLinkChildren {
  title: string;
  label?: string;
  href: string;
  icon: LucideIcon;
}

type ExclusiveNavLink =
  | (NavLink & { href: string; children?: never })
  | (NavLink & {
      href?: never;
      children: NavLinkChildren[];
      alwaysInActive?: never;
    });

export type { NavLink, NavLinkChildren, ExclusiveNavLink };
