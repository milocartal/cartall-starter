"use client";

import { Loader2, Plus } from "lucide-react";
import Link from "next/link";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { organizationFormSchema } from "@/modules/organizations/schemas";

interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: string;
  memberCount: number;
  teamCount: number;
}

export function OrganizationsList({
  organizations
}: {
  organizations: OrganizationSummary[];
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [pending, setPending] = useState(false);

  async function createOrganization(event: React.FormEvent) {
    event.preventDefault();
    const parsed = organizationFormSchema.safeParse({ name, slug });
    if (!parsed.success) {
      toast.error("Vérifiez le nom et le slug de l'organisation.");
      return;
    }
    setPending(true);
    const result = await authClient.organization.create(parsed.data);
    setPending(false);
    if (result.error || !result.data) {
      toast.error(result.error?.message ?? "Création impossible.");
      return;
    }
    toast.success("Organisation créée.");
    router.push(`/app/organizations/${result.data.id}/settings`);
    router.refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <div className="grid gap-4 sm:grid-cols-2">
        {organizations.map((organization) => (
          <Link
            href={`/app/organizations/${organization.id}/settings`}
            key={organization.id}
          >
            <Card className="h-full transition-shadow hover:shadow-md">
              <CardHeader>
                <CardTitle>{organization.name}</CardTitle>
                <CardDescription>/{organization.slug}</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground text-sm">
                {organization.memberCount} membre(s) · {organization.teamCount}{" "}
                équipe(s) · rôle {organization.role}
              </CardContent>
            </Card>
          </Link>
        ))}
        {!organizations.length && (
          <p className="text-muted-foreground py-10 text-sm">
            Vous n&apos;appartenez encore à aucune organisation.
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Nouvelle organisation</CardTitle>
          <CardDescription>
            Vous en deviendrez automatiquement propriétaire.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={createOrganization}>
            <div className="space-y-2">
              <Label htmlFor="organization-name">Nom</Label>
              <Input
                id="organization-name"
                value={name}
                maxLength={100}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="organization-slug">Slug</Label>
              <Input
                id="organization-slug"
                value={slug}
                maxLength={80}
                placeholder="mon-organisation"
                onChange={(event) => setSlug(event.target.value.toLowerCase())}
              />
            </div>
            <Button type="submit" disabled={pending}>
              {pending ? <Loader2 className="animate-spin" /> : <Plus />}
              Créer
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
