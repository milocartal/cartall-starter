import { cn } from "@/lib/utils";

export function AppShell({
  sidebar,
  children,
  className
}: {
  sidebar: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-h-screen w-full", className)}>
      {sidebar}
      <div className="relative min-h-screen min-w-0 flex-1 overflow-x-hidden">
        {children}
      </div>
    </div>
  );
}
