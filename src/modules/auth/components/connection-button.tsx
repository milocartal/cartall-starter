"use client";

// Client-only authentication control.

import { signOut } from "@/auth-client";
import { Fragment } from "react";
import { Power, PowerOff } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Session } from "@/auth-client";
import { useRouter } from "next/navigation";

export const ConnectionButton: React.FC<{
  readonly session: Session | null;
  open?: boolean;
}> = ({ session, open = true }) => {
  const router = useRouter();

  function signIn() {
    router.push("/login");
  }
  return (
    <Fragment>
      {session ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              className="w-full"
              variant={"secondary"}
              onClick={() => signOut()}
              size={!open ? "icon" : "default"}
            >
              <PowerOff className={"h-4 w-4"} />
              <span className={cn("ml-2", !open && "sr-only")}>
                Se déconnecter
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" className={!open ? "" : "hidden"}>
            Se déconnecter
          </TooltipContent>
        </Tooltip>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              className="w-full"
              variant={"default"}
              onClick={() => signIn()}
              size={!open ? "icon" : "default"}
            >
              <Power className={"h-4 w-4"} />
              <span className={cn("ml-2", !open && "sr-only")}>
                Se connecter
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent side="right" className={!open ? "" : "hidden"}>
            Se connecter
          </TooltipContent>
        </Tooltip>
      )}
    </Fragment>
  );
};
