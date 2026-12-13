import Link from "next/link";
import { getSession } from "@/auth";
import { Button } from "@/components/ui/button";
import { AcceptInvitation } from "@/modules/organizations/components/accept-invitation";

export default async function AcceptInvitationPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession();
  const callbackURL = `/accept-invitation/${encodeURIComponent(id)}`;

  return (
    <main className="flex min-h-screen items-center justify-center p-6">
      {session ? (
        <AcceptInvitation invitationId={id} />
      ) : (
        <div className="max-w-lg space-y-5 text-center">
          <h1 className="text-3xl font-bold">Vous avez été invité</h1>
          <p className="text-muted-foreground">
            Connectez-vous avec l&apos;adresse destinataire, ou créez votre
            compte, pour accepter l&apos;invitation.
          </p>
          <div className="flex justify-center gap-3">
            <Button asChild>
              <Link
                href={`/login?callbackURL=${encodeURIComponent(callbackURL)}`}
              >
                Se connecter
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/register?invitationId=${encodeURIComponent(id)}`}>
                Créer un compte
              </Link>
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
