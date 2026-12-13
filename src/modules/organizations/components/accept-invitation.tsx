"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { authClient } from "@/auth-client";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";

export function AcceptInvitation({ invitationId }: { invitationId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function accept() {
    setPending(true);
    const result = await authClient.organization.acceptInvitation({
      invitationId
    });
    if (result.error || !result.data) {
      setPending(false);
      toast.error(
        result.error?.message ?? "Cette invitation n'est plus valide."
      );
      return;
    }
    await authClient.organization.setActive({
      organizationId: result.data.member.organizationId
    });
    toast.success("Invitation acceptée.");
    router.push(
      `/app/organizations/${result.data.member.organizationId}/settings`
    );
    router.refresh();
  }

  return (
    <Card className="w-full max-w-lg">
      <CardHeader className="text-center">
        <CheckCircle2 className="text-primary mx-auto size-10" />
        <CardTitle>Invitation à une organisation</CardTitle>
        <CardDescription>
          Confirmez pour rejoindre l&apos;organisation avec le rôle prévu par
          l&apos;invitation.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button className="w-full" onClick={accept} disabled={pending}>
          {pending && <Loader2 className="animate-spin" />}
          Accepter l&apos;invitation
        </Button>
      </CardContent>
    </Card>
  );
}
