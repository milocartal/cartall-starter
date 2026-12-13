import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const styles = {
  neutral: "",
  success:
    "border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning:
    "border-amber-600/30 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  danger: "border-red-600/30 bg-red-500/10 text-red-700 dark:text-red-400",
  info: "border-blue-600/30 bg-blue-500/10 text-blue-700 dark:text-blue-400"
} as const;

export function StatusBadge({
  status = "neutral",
  className,
  ...props
}: React.ComponentProps<typeof Badge> & { status?: keyof typeof styles }) {
  return (
    <Badge
      variant="outline"
      className={cn(styles[status], className)}
      {...props}
    />
  );
}
