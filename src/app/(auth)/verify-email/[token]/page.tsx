import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { VerifyEmailContent } from "@/modules/auth/components/verify-email-content";

export const metadata: Metadata = {
  title: "Vérification de l'email",
  description: "Vérification de votre adresse email Cart’All"
};

interface VerifyEmailPageProps {
  params: Promise<{
    token: string;
  }>;
}

export default async function VerifyEmailPage({
  params
}: VerifyEmailPageProps) {
  const { token } = await params;

  if (!token || token.trim().length === 0) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <div className="w-full max-w-md">
        <VerifyEmailContent token={token} />
      </div>
    </div>
  );
}
