import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/modules/auth/components/register-form";
import { Footer } from "@/components/navigation/footer";
import { getSession } from "@/auth";

export const metadata: Metadata = {
  title: "Créer un compte",
  description: "Créez votre compte Cart’All pour démarrer votre espace projet"
};

export default async function RegisterPage({
  searchParams
}: {
  searchParams: Promise<{ invitationId?: string }>;
}) {
  const session = await getSession();
  const { invitationId } = await searchParams;

  if (session) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen w-full flex-col">
      <div className="flex flex-1 items-center justify-center p-4">
        <div className="w-full max-w-md">
          <RegisterForm invitationId={invitationId} />
        </div>
      </div>
      <Footer />
    </div>
  );
}
