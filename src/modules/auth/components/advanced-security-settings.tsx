"use client";

import { useCallback, useEffect, useState } from "react";
import type { Passkey } from "@better-auth/passkey";
import { KeyRound, Loader2, Plus, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/auth-client";
import { CopyButton, SettingsSection } from "@/components/design-system";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Enrollment = { totpURI: string; backupCodes: string[] };

function BackupCodes({ codes }: { codes: string[] }) {
  return (
    <div className="bg-muted space-y-3 rounded-lg border p-4">
      <p className="text-sm font-medium">Codes de récupération</p>
      <p className="text-muted-foreground text-sm">
        Conservez-les hors de l’application. Chaque code ne fonctionne qu’une
        fois et ils ne seront plus affichés après avoir quitté cette page.
      </p>
      <code className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
        {codes.map((code) => (
          <span key={code}>{code}</span>
        ))}
      </code>
      <CopyButton value={codes.join("\n")} label="Copier les codes" />
    </div>
  );
}

function TwoFactorSettings({
  initiallyEnabled
}: {
  initiallyEnabled: boolean;
}) {
  const [enabled, setEnabled] = useState(initiallyEnabled);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [pending, setPending] = useState(false);

  async function beginEnrollment() {
    setPending(true);
    const result = await authClient.twoFactor.enable({
      password,
      method: "totp"
    });
    setPending(false);
    if (result.error || !result.data || result.data.method !== "totp") {
      toast.error(
        result.error?.message ?? "Impossible de démarrer l’activation."
      );
      return;
    }
    setEnrollment({
      totpURI: result.data.totpURI,
      backupCodes: result.data.backupCodes
    });
    setBackupCodes(result.data.backupCodes);
    setPassword("");
  }

  async function verifyEnrollment() {
    setPending(true);
    const result = await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (result.error) {
      toast.error(result.error.message ?? "Code incorrect.");
      return;
    }
    setEnabled(true);
    setEnrollment(null);
    setCode("");
    toast.success("Double authentification activée.");
  }

  async function disable() {
    setPending(true);
    const result = await authClient.twoFactor.disable({ password });
    setPending(false);
    if (result.error) {
      toast.error(result.error.message ?? "Impossible de désactiver la 2FA.");
      return;
    }
    setEnabled(false);
    setPassword("");
    setBackupCodes([]);
    toast.success("Double authentification désactivée.");
  }

  async function regenerateCodes() {
    setPending(true);
    const result = await authClient.twoFactor.generateBackupCodes({ password });
    setPending(false);
    if (result.error || !result.data) {
      toast.error(
        result.error?.message ?? "Impossible de renouveler les codes."
      );
      return;
    }
    setBackupCodes(result.data.backupCodes);
    setPassword("");
    toast.success("Les anciens codes ont été invalidés.");
  }

  return (
    <SettingsSection
      title="Double authentification"
      description="Protégez la connexion avec un code TOTP et des codes de récupération chiffrés."
    >
      <div className="space-y-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <ShieldCheck className="size-4" aria-hidden="true" />
          {enabled ? "Activée" : "Désactivée"}
        </div>

        {enrollment ? (
          <div className="space-y-4">
            <p className="text-muted-foreground text-sm">
              Ajoutez cette clé dans votre application d’authentification, puis
              saisissez le code à six chiffres pour terminer l’activation.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <code className="bg-muted max-w-full overflow-x-auto rounded p-2 text-xs">
                {enrollment.totpURI}
              </code>
              <CopyButton value={enrollment.totpURI} label="Copier la clé" />
            </div>
            <div className="max-w-xs space-y-2">
              <Label htmlFor="totp-enrollment-code">Code TOTP</Label>
              <Input
                id="totp-enrollment-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
              />
            </div>
            <Button
              type="button"
              disabled={pending || code.trim().length < 6}
              onClick={verifyEnrollment}
            >
              {pending && <Loader2 className="animate-spin" />}
              Vérifier et activer
            </Button>
          </div>
        ) : (
          <div className="max-w-sm space-y-3">
            <Label htmlFor="two-factor-password">Mot de passe actuel</Label>
            <Input
              id="two-factor-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <div className="flex flex-wrap gap-2">
              {enabled ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={pending || !password}
                    onClick={regenerateCodes}
                  >
                    Renouveler les codes
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    disabled={pending || !password}
                    onClick={disable}
                  >
                    Désactiver
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  disabled={pending || !password}
                  onClick={beginEnrollment}
                >
                  {pending && <Loader2 className="animate-spin" />}
                  Activer la 2FA
                </Button>
              )}
            </div>
          </div>
        )}

        {backupCodes.length > 0 && <BackupCodes codes={backupCodes} />}
      </div>
    </SettingsSection>
  );
}

function PasskeySettings() {
  const [passkeys, setPasskeys] = useState<Passkey[]>([]);
  const [isPending, setIsPending] = useState(true);
  const [name, setName] = useState("");
  const [pending, setPending] = useState(false);

  const loadPasskeys = useCallback(async () => {
    setIsPending(true);
    const result = await authClient.passkey.listUserPasskeys();
    if (result.data) setPasskeys(result.data);
    setIsPending(false);
  }, []);

  useEffect(() => {
    let active = true;
    void authClient.passkey.listUserPasskeys().then((result) => {
      if (!active) return;
      if (result.data) setPasskeys(result.data);
      setIsPending(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function addPasskey() {
    setPending(true);
    const result = await authClient.passkey.addPasskey({
      name: name.trim() || undefined
    });
    setPending(false);
    if (result.error) {
      toast.error(result.error.message ?? "Impossible d’ajouter la passkey.");
      return;
    }
    setName("");
    await loadPasskeys();
    toast.success("Passkey ajoutée.");
  }

  async function removePasskey(id: string) {
    const result = await authClient.passkey.deletePasskey({ id });
    if (result.error) {
      toast.error(
        result.error.message ?? "Impossible de supprimer la passkey."
      );
      return;
    }
    await loadPasskeys();
    toast.success("Passkey supprimée.");
  }

  return (
    <SettingsSection
      title="Passkeys"
      description="Utilisez la biométrie ou la clé de sécurité de votre appareil, sans transmettre de mot de passe."
    >
      <div className="space-y-4">
        <div className="flex max-w-lg flex-col gap-2 sm:flex-row">
          <Input
            aria-label="Nom de la nouvelle passkey"
            placeholder="Ex. MacBook professionnel"
            value={name}
            maxLength={100}
            onChange={(event) => setName(event.target.value)}
          />
          <Button type="button" disabled={pending} onClick={addPasskey}>
            {pending ? <Loader2 className="animate-spin" /> : <Plus />}
            Ajouter
          </Button>
        </div>

        {isPending ? (
          <p className="text-muted-foreground text-sm">Chargement…</p>
        ) : passkeys?.length ? (
          <ul className="divide-y rounded-lg border">
            {passkeys.map((passkey) => (
              <li key={passkey.id} className="flex items-center gap-3 p-3">
                <KeyRound className="text-muted-foreground size-4" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {passkey.name || "Passkey sans nom"}
                  </p>
                  <p className="text-muted-foreground text-xs">
                    Ajoutée le{" "}
                    {new Date(passkey.createdAt).toLocaleDateString("fr-FR")}
                  </p>
                </div>
                <Button
                  type="button"
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Supprimer ${passkey.name || "la passkey"}`}
                  onClick={() => removePasskey(passkey.id)}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-muted-foreground text-sm">
            Aucune passkey enregistrée.
          </p>
        )}
      </div>
    </SettingsSection>
  );
}

export function AdvancedSecuritySettings({
  twoFactorEnabled,
  twoFactorAvailable,
  passkeyAvailable
}: {
  twoFactorEnabled: boolean;
  twoFactorAvailable: boolean;
  passkeyAvailable: boolean;
}) {
  if (!twoFactorAvailable && !passkeyAvailable) return null;

  return (
    <div className="grid gap-6">
      {twoFactorAvailable && (
        <TwoFactorSettings initiallyEnabled={twoFactorEnabled} />
      )}
      {passkeyAvailable && <PasskeySettings />}
    </div>
  );
}
