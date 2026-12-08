import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/modules/auth/components/login-form";
import { Footer } from "@/components/navigation/footer";
import { getSession } from "@/auth";
import { HydrateClient } from "@/trpc/server";
import { env, getSocialProvidersEnv } from "@/env";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre compte Cart’All"
};

export default async function Login({
  searchParams
}: {
  searchParams: Promise<{ callbackURL?: string }>;
}) {
  const session = await getSession();
  const { callbackURL } = await searchParams;
  const safeCallbackURL = callbackURL?.startsWith("/") ? callbackURL : "/app";

  if (session) {
    redirect(safeCallbackURL);
  }
  const providers = getSocialProvidersEnv();
  const socialProviders = [
    ...(providers.github ? (["github"] as const) : []),
    ...(providers.google ? (["google"] as const) : [])
  ];
  return (
    <HydrateClient>
      <div className="flex min-h-screen w-full flex-col">
        <main className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">
            <LoginForm
              callbackURL={safeCallbackURL}
              socialProviders={socialProviders}
              passkeyEnabled={env.AUTH_PASSKEY_ENABLED}
            />
          </div>
        </main>
        <Footer />
      </div>
    </HydrateClient>
  );
}
