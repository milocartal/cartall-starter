"use client";

import { useState } from "react";
import { Loader2, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { authClient } from "@/auth-client";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function TwoFactorChallenge() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [backupMode, setBackupMode] = useState(false);
  const [trustDevice, setTrustDevice] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    const result = backupMode
      ? await authClient.twoFactor.verifyBackupCode({ code, trustDevice })
      : await authClient.twoFactor.verifyTotp({ code, trustDevice });
    setPending(false);
    if (result.error) {
      setError(result.error.message ?? "Le code n’est pas valide.");
      return;
    }
    const callbackURL = sessionStorage.getItem("auth-callback-url") ?? "/app";
    sessionStorage.removeItem("auth-callback-url");
    router.replace(callbackURL.startsWith("/") ? callbackURL : "/app");
    router.refresh();
  }

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2 text-center">
        <ShieldCheck className="text-primary mx-auto size-12" />
        <h1 className="text-2xl font-bold">Vérification en deux étapes</h1>
        <p className="text-muted-foreground text-sm">
          {backupMode
            ? "Saisissez l’un de vos codes de récupération."
            : "Saisissez le code généré par votre application d’authentification."}
        </p>
      </div>
      <form
        className="bg-card space-y-4 rounded-lg border p-6"
        onSubmit={verify}
      >
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="space-y-2">
          <Label htmlFor="two-factor-code">
            {backupMode ? "Code de récupération" : "Code TOTP"}
          </Label>
          <Input
            id="two-factor-code"
            autoFocus
            autoComplete="one-time-code"
            inputMode={backupMode ? "text" : "numeric"}
            maxLength={backupMode ? 32 : 8}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          <Checkbox
            id="trust-device"
            checked={trustDevice}
            onCheckedChange={(checked) => setTrustDevice(checked === true)}
          />
          <Label htmlFor="trust-device">Faire confiance à cet appareil</Label>
        </div>
        <Button className="w-full" disabled={pending || code.length < 6}>
          {pending && <Loader2 className="animate-spin" />}
          Vérifier
        </Button>
        <Button
          className="w-full"
          type="button"
          variant="ghost"
          onClick={() => {
            setBackupMode((value) => !value);
            setCode("");
            setError(null);
          }}
        >
          {backupMode
            ? "Utiliser un code TOTP"
            : "Utiliser un code de récupération"}
        </Button>
      </form>
    </div>
  );
}
