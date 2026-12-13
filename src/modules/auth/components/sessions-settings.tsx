"use client";

import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Laptop, Loader2, RefreshCw, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/auth-client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

interface ActiveSession {
  id: string;
  token: string;
  createdAt: Date;
  expiresAt: Date;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export function SessionsSettings({
  currentSessionId
}: {
  currentSessionId: string;
}) {
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    const result = await authClient.listSessions();
    if (result.error) {
      toast.error(
        result.error.message ?? "Impossible de charger les sessions."
      );
    } else {
      setSessions(result.data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void authClient.listSessions().then((result) => {
      if (!active) return;
      if (result.error) {
        toast.error(
          result.error.message ?? "Impossible de charger les sessions."
        );
      } else {
        setSessions(result.data ?? []);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function revoke(token: string) {
    const result = await authClient.revokeSession({ token });
    if (result.error) {
      toast.error(result.error.message ?? "Impossible de révoquer la session.");
      return;
    }
    toast.success("Session révoquée.");
    await loadSessions();
  }

  async function revokeOthers() {
    const result = await authClient.revokeOtherSessions();
    if (result.error) {
      toast.error(
        result.error.message ?? "Impossible de révoquer les autres sessions."
      );
      return;
    }
    toast.success("Toutes les autres sessions ont été révoquées.");
    await loadSessions();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Sessions actives</CardTitle>
        <CardDescription>
          Appareils actuellement connectés à votre compte.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={revokeOthers} type="button" variant="outline">
            Révoquer les autres sessions
          </Button>
          <Button onClick={loadSessions} type="button" variant="ghost">
            <RefreshCw /> Actualiser
          </Button>
        </div>

        {loading ? (
          <div className="text-muted-foreground flex items-center gap-2 text-sm">
            <Loader2 className="size-4 animate-spin" /> Chargement…
          </div>
        ) : (
          <ul className="divide-y rounded-lg border">
            {sessions.map((session) => {
              const current = session.id === currentSessionId;
              const mobile = /mobile|android|iphone/i.test(
                session.userAgent ?? ""
              );
              return (
                <li
                  className="flex flex-wrap items-center justify-between gap-4 p-4"
                  key={session.id}
                >
                  <div className="flex min-w-0 items-start gap-3">
                    {mobile ? (
                      <Smartphone className="mt-1 size-5 shrink-0" />
                    ) : (
                      <Laptop className="mt-1 size-5 shrink-0" />
                    )}
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">
                          {mobile ? "Appareil mobile" : "Navigateur"}
                        </span>
                        {current && <Badge>Session actuelle</Badge>}
                      </div>
                      <p className="text-muted-foreground truncate text-xs">
                        {session.userAgent ?? "Appareil non identifié"}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {session.ipAddress ?? "IP non disponible"} · créée le{" "}
                        {format(new Date(session.createdAt), "Pp", {
                          locale: fr
                        })}
                      </p>
                    </div>
                  </div>
                  {!current && (
                    <Button
                      onClick={() => revoke(session.token)}
                      type="button"
                      variant="destructive"
                      size="sm"
                    >
                      Révoquer
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
