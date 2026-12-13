"use client";

import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/design-system";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { api } from "@/trpc/react";

export function EntitlementAdmin() {
  const [subjectType, setSubjectType] = useState<"user" | "organization">(
    "user"
  );
  const [subjectId, setSubjectId] = useState("");
  const [key, setKey] = useState("");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const list = api.billing.adminListEntitlements.useQuery({
    page: 1,
    pageSize: 50,
    activeOnly: true
  });
  const grant = api.billing.adminGrantEntitlement.useMutation({
    onSuccess: async () => {
      await list.refetch();
      toast.success("Droit attribué.");
    }
  });
  const revoke = api.billing.adminRevokeEntitlement.useMutation({
    onSuccess: async () => {
      await list.refetch();
      toast.success("Droit révoqué.");
    }
  });

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const numberValue = Number(value);
    const parsedValue =
      value === "true"
        ? true
        : value === "false"
          ? false
          : Number.isFinite(numberValue) && value.trim() !== ""
            ? numberValue
            : value;
    await grant.mutateAsync({
      ...(subjectType === "user"
        ? { userId: subjectId }
        : { organizationId: subjectId }),
      key,
      value: parsedValue,
      reason: reason || undefined,
      expiresAt: new Date(expiresAt)
    });
  }

  return (
    <div className="grid gap-8">
      <form className="grid gap-4 rounded-lg border p-4" onSubmit={submit}>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <Label>Type de bénéficiaire</Label>
            <Select
              value={subjectType}
              onValueChange={(next) =>
                setSubjectType(next as "user" | "organization")
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Utilisateur</SelectItem>
                <SelectItem value="organization">Organisation</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="entitlement-subject">Identifiant</Label>
            <Input
              id="entitlement-subject"
              required
              maxLength={200}
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entitlement-key">Clé</Label>
            <Input
              id="entitlement-key"
              required
              placeholder="articles.max"
              maxLength={100}
              value={key}
              onChange={(event) => setKey(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entitlement-value">Valeur</Label>
            <Input
              id="entitlement-value"
              required
              maxLength={500}
              value={value}
              onChange={(event) => setValue(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entitlement-expiry">Expiration</Label>
            <Input
              id="entitlement-expiry"
              required
              type="datetime-local"
              value={expiresAt}
              onChange={(event) => setExpiresAt(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entitlement-reason">Motif</Label>
            <Input
              id="entitlement-reason"
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
        </div>
        <Button className="w-fit" disabled={grant.isPending} type="submit">
          Attribuer sans abonnement Stripe
        </Button>
      </form>

      <div className="space-y-3">
        {list.data?.items.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
          >
            <div>
              <p className="font-medium">
                {item.key} = {String(item.value)}
              </p>
              <p className="text-muted-foreground text-sm">
                {item.user?.email ?? item.organization?.name} · expire le{" "}
                {item.expiresAt?.toLocaleString("fr-FR") ?? "jamais"}
              </p>
            </div>
            <ConfirmDialog
              destructive
              title="Révoquer ce droit ?"
              description="L'accès effectif sera recalculé immédiatement."
              confirmLabel="Révoquer"
              trigger={<Button variant="outline">Révoquer</Button>}
              onConfirm={async () => {
                await revoke.mutateAsync({ entitlementId: item.id });
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
