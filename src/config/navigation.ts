import {
  BookOpen,
  Building2,
  Component,
  FileSearch,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  PanelTop,
  Settings,
  ShieldCheck,
  Users
} from "lucide-react";
import type { ExclusiveNavLink } from "@/components/navigation/sidebar/type";

const mainNavigation: ExclusiveNavLink[] = [
  {
    title: "Dashboard",
    href: "/app",
    icon: LayoutDashboard,
    alwaysInActive: true
  },
  { title: "Articles", href: "/app/articles", icon: BookOpen },
  { title: "Organisations", href: "/app/organizations", icon: Building2 },
  { title: "Paramètres", href: "/app/settings", icon: Settings },
  { title: "Composants", href: "/app/components", icon: Component }
];

export function getAppNavigation(
  isAdmin: boolean,
  billingEnabled = false
): ExclusiveNavLink[][] {
  return [
    [
      ...mainNavigation,
      ...(billingEnabled
        ? [{ title: "Abonnement", href: "/app/billing", icon: CreditCard }]
        : [])
    ],
    ...(isAdmin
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
}

export const adminNavigation: ExclusiveNavLink[][] = [
  [
    { title: "Vue d’ensemble", href: "/admin", icon: LayoutDashboard },
    { title: "Utilisateurs", href: "/admin/users", icon: Users },
    { title: "Organisations", href: "/admin/organizations", icon: Building2 }
  ],
  [
    { title: "Journal", href: "/admin/audit-logs", icon: FileSearch },
    { title: "Droits manuels", href: "/admin/entitlements", icon: KeyRound }
  ],
  [{ title: "Application", href: "/app", icon: PanelTop }]
];
