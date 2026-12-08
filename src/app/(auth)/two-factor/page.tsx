import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { env } from "@/env";
import { TwoFactorChallenge } from "@/modules/auth/components/two-factor-challenge";

export const metadata: Metadata = { title: "Double authentification" };

export default function TwoFactorPage() {
  if (!env.AUTH_TWO_FACTOR_ENABLED) redirect("/login");

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md">
        <TwoFactorChallenge />
      </div>
    </main>
  );
}
