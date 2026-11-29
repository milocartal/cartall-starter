"use client";

import { Loader2, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { signOut } from "@/auth-client";
import { useEffect } from "react";

export default function LogoutPage() {
  const router = useRouter();

  useEffect(() => {
    const performLogout = async () => {
      await signOut();

      // Attendre un peu puis rediriger
      setTimeout(() => {
        router.push("/login");
        router.refresh();
      }, 1500);
    };

    void performLogout();
  }, [router]);

  return (
    <main className="from-background to-muted flex min-h-screen w-full items-center justify-center bg-linear-to-br p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center space-y-2 text-center">
          <div className="bg-primary text-primary-foreground flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg">
            <LogOut className="h-8 w-8" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight">Déconnexion</h1>
          <p className="text-muted-foreground max-w-sm text-center">
            Vous allez être déconnecté dans un instant
          </p>
        </div>

        {/* Content */}
        <div className="bg-card rounded-lg border p-8 shadow-sm">
          <div className="flex flex-col items-center space-y-4">
            <Loader2 className="text-primary h-8 w-8 animate-spin" />
            <p className="text-muted-foreground text-center text-sm">
              Déconnexion en cours...
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
