"use client";

import { useTheme } from "next-themes";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Field, FieldLabel } from "@/components/ui/field";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";

type ThemePreference = "light" | "dark" | "system";
type LocalePreference = "fr-FR" | "en-US";

export function PreferencesSettings({
  initialTheme,
  initialLocale
}: {
  initialTheme: ThemePreference;
  initialLocale: LocalePreference;
}) {
  const { setTheme } = useTheme();
  const [themePreference, setThemePreference] =
    useState<ThemePreference>(initialTheme);
  const [locale, setLocale] = useState<LocalePreference>(initialLocale);
  const [saving, setSaving] = useState(false);

  async function save() {
    setSaving(true);
    const result = await authClient.updateUser({
      theme: themePreference,
      locale
    });
    setSaving(false);
    if (result.error) {
      toast.error(
        result.error.message ?? "Impossible d'enregistrer les préférences."
      );
      return;
    }
    setTheme(themePreference);
    toast.success("Préférences enregistrées.");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Préférences</CardTitle>
        <CardDescription>
          Préférences persistées avec votre compte. La langue prépare la future
          internationalisation de l&apos;interface.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field>
          <FieldLabel htmlFor="settings-theme">Thème</FieldLabel>
          <Select
            value={themePreference}
            onValueChange={(value: ThemePreference) =>
              setThemePreference(value)
            }
          >
            <SelectTrigger id="settings-theme">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="system">Système</SelectItem>
              <SelectItem value="light">Clair</SelectItem>
              <SelectItem value="dark">Sombre</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="settings-locale">Langue préférée</FieldLabel>
          <Select
            value={locale}
            onValueChange={(value: LocalePreference) => setLocale(value)}
          >
            <SelectTrigger id="settings-locale">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fr-FR">Français</SelectItem>
              <SelectItem value="en-US">English</SelectItem>
            </SelectContent>
          </Select>
        </Field>
        <Button disabled={saving} onClick={save} type="button">
          Enregistrer les préférences
        </Button>
      </CardContent>
    </Card>
  );
}
