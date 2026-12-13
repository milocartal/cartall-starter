import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ResetPasswordForm } from "@/modules/auth/components/reset-password-form";
import { getSession } from "@/auth";

export const metadata: Metadata = {
  title: "Réinitialiser le mot de passe",
  description: "Choisissez un nouveau mot de passe pour votre compte Cart’All"
};

interface ResetPasswordPageProps {
  params: Promise<{
    token: string;
  }>;
}

export default async function ResetPasswordPage({
  params
}: ResetPasswordPageProps) {
  const session = await getSession();

  if (session) {
    redirect("/");
  }

  const { token } = await params;

  if (!token || token.trim().length === 0) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen w-full items-center justify-center p-4">
      <div className="w-full max-w-md">
        <ResetPasswordForm token={token} />
      </div>
    </div>
  );
}
