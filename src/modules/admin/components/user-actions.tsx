"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { api } from "@/trpc/react";

export function AdminUserActions({
  userId,
  banned,
  role
}: {
  userId: string;
  banned: boolean;
  role: string;
}) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const options = {
    onSuccess: () => {
      toast.success("Action administrative enregistrée.");
      router.refresh();
    },
    onError: (error: { message: string }) => toast.error(error.message)
  };
  const ban = api.admin.banUser.useMutation(options);
  const unban = api.admin.unbanUser.useMutation(options);
  const setRole = api.admin.setRole.useMutation(options);
  const revokeSessions = api.admin.revokeSessions.useMutation(options);
  const pending =
    ban.isPending ||
    unban.isPending ||
    setRole.isPending ||
    revokeSessions.isPending;

  return (
    <section className="space-y-4 rounded-xl border p-6">
      <h2 className="text-lg font-semibold">Actions sensibles</h2>
      {banned ? (
        <Button
          disabled={pending}
          onClick={() => unban.mutate({ userId })}
          variant="outline"
        >
          Débannir
        </Button>
      ) : (
        <div className="flex max-w-xl gap-2">
          <Input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            maxLength={500}
            placeholder="Motif du bannissement"
          />
          <Button
            disabled={pending || !reason.trim()}
            variant="destructive"
            onClick={() => {
              if (
                window.confirm("Bannir ce compte et révoquer ses sessions ?")
              ) {
                ban.mutate({ userId, reason });
              }
            }}
          >
            Bannir
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={pending}
          variant="outline"
          onClick={() => {
            const nextRole = role === "admin" ? "user" : "admin";
            if (window.confirm(`Attribuer le rôle ${nextRole} à ce compte ?`)) {
              setRole.mutate({ userId, role: nextRole });
            }
          }}
        >
          {role === "admin" ? "Retirer le rôle admin" : "Promouvoir admin"}
        </Button>
        <Button
          disabled={pending}
          variant="outline"
          onClick={() => {
            if (window.confirm("Révoquer toutes les sessions de ce compte ?")) {
              revokeSessions.mutate({ userId });
            }
          }}
        >
          Révoquer les sessions
        </Button>
      </div>
    </section>
  );
}
