"use client";

import { MoveLeft } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import type { Session } from "@/auth-client";

interface HeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  readonly title: string;
  readonly session?: Session | null;
  readonly back?: boolean;
  readonly children?: React.ReactNode;
}

export const Header: React.FC<HeaderProps> = ({
  title,
  back,
  session,
  children,
  className
}) => {
  const router = useRouter();
  const { open, isMobile } = useSidebar();
  return (
    <header
      className={cn(
        `bg-sidebar border-sidebar-border fixed z-10 flex h-20 items-center justify-between border-b px-4`,
        isMobile
          ? "w-full"
          : open
            ? "w-[calc(100%-16rem)]"
            : "w-[calc(100%-3rem)]",
        className
      )}
    >
      <div className="mr-2 flex items-center gap-2">
        {isMobile ? (
          <SidebarTrigger />
        ) : (
          back && (
            <Button
              variant={"default"}
              className="flex gap-2"
              size={"sm"}
              onClick={() => router.back()}
            >
              <MoveLeft className="h-3 w-3" />
              Retour
            </Button>
          )
        )}
        <div>
          <h1 className="text-text ml-2 text-sm font-bold md:text-xl xl:text-2xl">
            {title}
          </h1>
          {session && (
            <p className="text-muted-foreground ml-2 text-xs xl:text-sm">
              Bienvenue, {session?.user?.name ?? session?.user?.email}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-end gap-4">{children}</div>
    </header>
  );
};

export const AppHeader = Header;
