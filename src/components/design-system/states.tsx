import { AlertCircle, Inbox, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function StateFrame({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed p-8 text-center",
        className
      )}
      {...props}
    />
  );
}

export function EmptyState({
  title,
  description,
  action,
  className
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <StateFrame className={className}>
      <Inbox aria-hidden="true" className="text-muted-foreground mb-3 size-8" />
      <h3 className="font-semibold">{title}</h3>
      {description ? (
        <p className="text-muted-foreground mt-1 max-w-md text-sm">
          {description}
        </p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </StateFrame>
  );
}

export function ErrorState({
  title = "Une erreur est survenue",
  description,
  onRetry,
  className
}: {
  title?: string;
  description?: React.ReactNode;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <StateFrame className={className} role="alert">
      <AlertCircle
        aria-hidden="true"
        className="text-destructive mb-3 size-8"
      />
      <h3 className="font-semibold">{title}</h3>
      {description ? (
        <p className="text-muted-foreground mt-1 max-w-md text-sm">
          {description}
        </p>
      ) : null}
      {onRetry ? (
        <Button className="mt-4" variant="outline" onClick={onRetry}>
          <RefreshCw />
          Réessayer
        </Button>
      ) : null}
    </StateFrame>
  );
}

export function LoadingState({
  label = "Chargement…",
  rows = 3,
  className
}: {
  label?: string;
  rows?: number;
  className?: string;
}) {
  return (
    <div
      className={cn("space-y-3 rounded-xl border p-5", className)}
      role="status"
      aria-label={label}
    >
      <div className="text-muted-foreground flex items-center gap-2 text-sm">
        <LoaderCircle className="size-4 animate-spin" />
        {label}
      </div>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton className="h-10 w-full" key={index} />
      ))}
    </div>
  );
}
