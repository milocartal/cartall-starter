"use client";
import type { Session } from "@/auth-client";
import { NavbarBase } from "./base";
import type { ExclusiveNavLink } from "./type";
import {
  BookOpen,
  Info,
  LogIn,
  Mail,
  Sparkles,
  Wrench,
  CreditCard
} from "lucide-react";

const links: ExclusiveNavLink[][] = [
  [
    { title: "Outils", href: "/tools", icon: Wrench },
    { title: "Tarifs", href: "/pricing", icon: CreditCard },
    { title: "Docs", href: "/docs", icon: BookOpen },
    { title: "À propos", href: "/about", icon: Info },
    { title: "Contact", href: "/contact", icon: Mail }
  ],
  [
    { title: "Se connecter", href: "/login", icon: LogIn },
    { title: "Créer mon espace", href: "/register", icon: Sparkles }
  ]
];

interface PublicNavbarProps {
  readonly session: Session | null;
}

export const PublicNavbar = ({ session }: PublicNavbarProps) => {
  return <NavbarBase links={links} session={session} basePage="/" />;
};
