import type { Metadata } from "next";
import { unauthorized } from "next/navigation";
import { getSession } from "@/auth";
import { DeleteAccountSettings } from "@/modules/auth/components/delete-account-settings";
import { PreferencesSettings } from "@/modules/auth/components/preferences-settings";
import { ProfileSettings } from "@/modules/auth/components/profile-settings";
import { SecuritySettings } from "@/modules/auth/components/security-settings";
import { AdvancedSecuritySettings } from "@/modules/auth/components/advanced-security-settings";
import { SessionsSettings } from "@/modules/auth/components/sessions-settings";
import { db } from "@/server/db";
import { env } from "@/env";
import { findSoleOwnedOrganizations } from "@/modules/organizations/server/organization.service";
import { PageContainer, PageHeader } from "@/components/design-system";
import { Header } from "@/components/navigation";

export const metadata: Metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) unauthorized();

  const [user, articleCount, soleOwnedOrganizations] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: session.user.id },
      select: {
        name: true,
        email: true,
        image: true,
        theme: true,
        locale: true,
        twoFactorEnabled: true
      }
    }),
    db.article.count({ where: { authorId: session.user.id } }),
    findSoleOwnedOrganizations(session.user.id)
  ]);

  const theme =
    user.theme === "light" || user.theme === "dark" ? user.theme : "system";
  const locale = user.locale === "en-US" ? "en-US" : "fr-FR";

  return (
    <>
      <Header title="Paramètres" />
      <PageContainer className="max-w-5xl">
        <PageHeader
          title="Paramètres"
          description="Gérez votre profil, votre sécurité et vos préférences."
        />

        <div className="grid gap-6">
          <ProfileSettings
            name={user.name}
            email={user.email}
            image={user.image}
            emailChangeEnabled={env.EMAIL_PROVIDER === "resend"}
            storageEnabled={env.STORAGE_PROVIDER === "s3"}
          />
          <SecuritySettings />
          <AdvancedSecuritySettings
            twoFactorEnabled={user.twoFactorEnabled === true}
            twoFactorAvailable={env.AUTH_TWO_FACTOR_ENABLED}
            passkeyAvailable={env.AUTH_PASSKEY_ENABLED}
          />
          <SessionsSettings currentSessionId={session.session.id} />
          <PreferencesSettings initialTheme={theme} initialLocale={locale} />
          <DeleteAccountSettings
            articleCount={articleCount}
            soleOwnedOrganizations={soleOwnedOrganizations}
          />
        </div>
      </PageContainer>
    </>
  );
}
