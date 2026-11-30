"use client";

import { Fragment } from "react";
import Link from "next/link";

import { usePathname } from "next/navigation";
import type { Session } from "@/auth-client";

import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Link as ShadLink } from "@/components/ui/link";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
  useSidebar
} from "@/components/ui/sidebar";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger
} from "@/components/ui/collapsible";
import { SidebarUserNav } from "./navbar-footer";
import type { ExclusiveNavLink, NavLink } from "./type";
import { ThemeToggle } from "@/components/theme-toggle";

interface NavbarBaseProps {
  readonly session: Session | null;
  readonly links: ExclusiveNavLink[][];
  readonly basePage?: string;
  readonly footerContent?: React.ReactNode;
}

export const NavbarBase: React.FC<NavbarBaseProps> = ({
  session,
  links,
  basePage,
  footerContent
}) => {
  const { open, isMobile, setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="bg-primary items-center justify-center border-b px-0 py-2">
        <Link
          href={basePage ?? "/"}
          className="cursor-pointer"
          onClick={() => {
            if (isMobile) setOpenMobile(false);
          }}
        >
          <div className="flex h-16 items-center justify-center">
            <h1 className="libertinus text-start text-2xl font-black text-white uppercase">
              {open ? "CART’ALL" : "C"}
            </h1>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        {links.map((group, index) => {
          return (
            <Fragment key={index}>
              <SidebarGroup>
                {group.map((link, index) => {
                  return <NavItem key={link.title + index} link={link} />;
                })}
              </SidebarGroup>
              {index !== links.length - 1 && <SidebarSeparator />}
            </Fragment>
          );
        })}
      </SidebarContent>

      <SidebarFooter>
        {footerContent}
        <div className="flex justify-end px-2 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
          <ThemeToggle persist={Boolean(session)} />
        </div>
        <SidebarUserNav session={session} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
};

function NavItem({ link }: { readonly link: NavLink }) {
  const pathname = usePathname();
  if (link.href) {
    return (
      <SidebarMenu>
        <SidebarMenuItem key={link.href}>
          <SidebarMenuButton asChild tooltip={link.title}>
            <ShadLink
              href={link.href}
              className={cn(
                "justify-start",
                !pathname.includes(link.href) && "text-text"
              )}
              variant={
                pathname.includes(link.href) && !link.alwaysInActive
                  ? "default"
                  : null
              }
            >
              <link.icon
                className={cn(
                  "h-4 w-4",
                  pathname.includes(link.href) && !link.alwaysInActive
                    ? "text-secondary"
                    : "text-text"
                )}
              />
              <span>{link.title}</span>
            </ShadLink>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    );
  } else if (link.children) {
    return (
      <SidebarMenu>
        <Collapsible
          defaultOpen={link.children.some((child) =>
            pathname.includes(child.href)
          )}
          className="group/collapsible"
        >
          <SidebarMenuItem>
            <CollapsibleTrigger asChild>
              <SidebarMenuButton asChild tooltip={link.label}>
                <Button
                  className={cn(
                    "justify-start",
                    !link.children.some((child) =>
                      pathname.includes(child.href)
                    ) && "text-text"
                  )}
                  variant={
                    link.children.some((child) => pathname.includes(child.href))
                      ? "default"
                      : null
                  }
                >
                  <link.icon
                    className={cn(
                      "h-4 w-4",
                      link.children.some((child) =>
                        pathname.includes(child.href)
                      )
                        ? "text-secondary"
                        : "text-text"
                    )}
                  />
                  <span>{link.title}</span>
                </Button>
              </SidebarMenuButton>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <SidebarMenuSub>
                {link.children.map((child) => {
                  return (
                    <SidebarMenuSubItem key={child.href} className="">
                      <SidebarMenuSubButton asChild>
                        <ShadLink
                          href={child.href}
                          className={cn(
                            "justify-start",
                            !pathname.includes(child.href) && "text-text"
                          )}
                          variant={
                            pathname.includes(child.href) ? "default" : null
                          }
                        >
                          <child.icon
                            className={cn(
                              "h-4 w-4",
                              pathname.includes(child.href)
                                ? "text-secondary"
                                : "text-text"
                            )}
                          />
                          <span>{child.title}</span>
                        </ShadLink>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  );
                })}
              </SidebarMenuSub>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    );
  }
  return null;
}
