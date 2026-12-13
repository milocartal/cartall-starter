"use client";

import { Loader2, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/auth-client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  persist = false,
  className
}: {
  persist?: boolean;
  className?: string;
}) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setMounted(true));
    return () => window.cancelAnimationFrame(frame);
  }, []);

  const isDark = resolvedTheme === "dark";

  async function toggleTheme() {
    const previousTheme = isDark ? "dark" : "light";
    const nextTheme = isDark ? "light" : "dark";
    setTheme(nextTheme);
    if (!persist) return;

    setSaving(true);
    const result = await authClient.updateUser({ theme: nextTheme });
    setSaving(false);
    if (result.error) {
      setTheme(previousTheme);
      toast.error(result.error.message ?? "Impossible d'enregistrer le thème.");
    }
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn("shrink-0", className)}
      data-persist={persist}
      aria-label="Changer de thème"
      title="Changer de thème"
      disabled={!mounted || saving}
      onClick={toggleTheme}
    >
      {saving ? (
        <Loader2 className="animate-spin" />
      ) : (
        <>
          <Sun className="hidden dark:block" />
          <Moon className="block dark:hidden" />
        </>
      )}
    </Button>
  );
}

export const ThemeSwitcher = ThemeToggle;
