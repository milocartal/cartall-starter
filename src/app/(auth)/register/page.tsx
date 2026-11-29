import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth";
import { Footer } from "@/components/navigation/footer";
import { getSession } from "@/auth";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Créez votre compte Cart’All pour démarrer votre espace projet"
};

export default async function RegisterPage() {
  const session = await getSession();

  if (session) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md">
          <RegisterForm />
        </div>
      </div>
      <Footer />
    </div>
  );
}
