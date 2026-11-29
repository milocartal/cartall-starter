import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth";
import { Footer } from "@/components/navigation/footer";
import { getSession } from "@/auth";
import { HydrateClient } from "@/trpc/server";

export const metadata: Metadata = {
  title: "Connexion",
  description: "Connectez-vous à votre compte Cart’All"
};

export default async function Login() {
  const session = await getSession();

  if (session) {
    redirect("/");
  }
  return (
    <HydrateClient>
      <div className="flex min-h-screen w-full flex-col">
        <main className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md">
            <LoginForm />
          </div>
        </main>
        <Footer />
      </div>
    </HydrateClient>
  );
}
