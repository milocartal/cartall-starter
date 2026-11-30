import type { Metadata } from "next";
import { unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { DeleteAccountSettings } from "@/modules/auth/components/delete-account-settings";
import { PreferencesSettings } from "@/modules/auth/components/preferences-settings";
import { ProfileSettings } from "@/modules/auth/components/profile-settings";
import { SecuritySettings } from "@/modules/auth/components/security-settings";
import { SessionsSettings } from "@/modules/auth/components/sessions-settings";
import { db } from "@/server/db";
import { env } from "@/env";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) unauthorized();

  const [user, articleCount] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        image: true,
        theme: true,
        locale: true
      }
    }),
    db.article.count({ where: { authorId: session.user.id } })
  ]);

  const theme =
    user.theme === "light" || user.theme === "dark" ? user.theme : "system";
  const locale = user.locale === "en-US" ? "en-US" : "fr-FR";

  return (
    <main className="mx-auto w-full max-w-5xl space-y-8 p-6 md:p-10">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">Paramètres</h1>
        <p className="text-muted-foreground">
          Gérez votre profil, votre sécurité et vos préférences.
        </p>
      </header>

      <div className="grid gap-6">
        <ProfileSettings
          name={user.name}
          email={user.email}
          image={user.image}
          emailChangeEnabled={env.EMAIL_PROVIDER === "resend"}
        />
        <SecuritySettings />
        <SessionsSettings currentSessionId={session.session.id} />
        <PreferencesSettings initialTheme={theme} initialLocale={locale} />
        <DeleteAccountSettings articleCount={articleCount} />
      </div>
    </main>
  );
}
