"use client";

import { Loader2, Plus, Trash2, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import {
  invitationFormSchema,
  organizationFormSchema,
  teamFormSchema
} from "@/modules/organizations/schemas";
import { OrganizationLogoUpload } from "@/modules/storage/components/file-upload";

interface WorkspaceMember {
  id: string;
  userId: string;
  role: string;
  user: { id: string; name: string; email?: string };
}

interface WorkspaceTeamMember {
  id: string;
  userId: string;
  user: { id: string; name: string; email?: string };
}

interface WorkspaceTeam {
  id: string;
  name: string;
  teamMembers: WorkspaceTeamMember[];
}

interface WorkspaceInvitation {
  id: string;
  email: string;
  role: string | null;
  expiresAt: string;
}

interface OrganizationWorkspaceProps {
  organization: {
    id: string;
    name: string;
    slug: string;
    members: WorkspaceMember[];
    invitations: WorkspaceInvitation[];
    teams: WorkspaceTeam[];
  };
  currentUserId: string;
  currentRole: string;
  emailEnabled: boolean;
  storageEnabled: boolean;
  billingEnabled: boolean;
}

function errorMessage(error: { message?: string } | null | undefined) {
  return error?.message ?? "L'opération n'a pas pu aboutir.";
}

export function OrganizationWorkspace({
  organization,
  currentUserId,
  currentRole,
  emailEnabled,
  storageEnabled,
  billingEnabled
}: OrganizationWorkspaceProps) {
  const router = useRouter();
  const canManage = currentRole
    .split(",")
    .some((role) => role === "owner" || role === "admin");
  const isOwner = currentRole.split(",").includes("owner");
  const [pending, setPending] = useState<string | null>(null);
  const [name, setName] = useState(organization.name);
  const [slug, setSlug] = useState(organization.slug);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"member" | "admin">("member");
  const [teamName, setTeamName] = useState("");

  async function updateOrganization(event: React.FormEvent) {
    event.preventDefault();
    const parsed = organizationFormSchema.safeParse({ name, slug });
    if (!parsed.success) return toast.error("Nom ou slug invalide.");
    setPending("organization");
    const result = await authClient.organization.update({
      organizationId: organization.id,
      data: parsed.data
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Organisation mise à jour.");
    router.refresh();
  }

  async function inviteMember(event: React.FormEvent) {
    event.preventDefault();
    const parsed = invitationFormSchema.safeParse({
      email: inviteEmail,
      role: inviteRole
    });
    if (!parsed.success) return toast.error("Invitation invalide.");
    setPending("invitation");
    const result = await authClient.organization.inviteMember({
      ...parsed.data,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    setInviteEmail("");
    toast.success("Invitation envoyée.");
    router.refresh();
  }

  async function updateRole(memberId: string, role: "member" | "admin") {
    setPending(memberId);
    const result = await authClient.organization.updateMemberRole({
      memberId,
      role,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Rôle mis à jour.");
    router.refresh();
  }

  async function removeMember(memberId: string) {
    setPending(memberId);
    const result = await authClient.organization.removeMember({
      memberIdOrEmail: memberId,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Membre retiré.");
    router.refresh();
  }

  async function cancelInvitation(invitationId: string) {
    setPending(invitationId);
    const result = await authClient.organization.cancelInvitation({
      invitationId
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Invitation annulée.");
    router.refresh();
  }

  async function createTeam(event: React.FormEvent) {
    event.preventDefault();
    const parsed = teamFormSchema.safeParse({ name: teamName });
    if (!parsed.success) return toast.error("Nom d'équipe invalide.");
    setPending("team");
    const result = await authClient.organization.createTeam({
      ...parsed.data,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    setTeamName("");
    toast.success("Équipe créée.");
    router.refresh();
  }

  async function addTeamMember(teamId: string, userId: string) {
    setPending(`${teamId}:${userId}`);
    const result = await authClient.organization.addTeamMember({
      teamId,
      userId,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Membre ajouté à l'équipe.");
    router.refresh();
  }

  async function removeTeamMember(teamId: string, userId: string) {
    setPending(`${teamId}:${userId}`);
    const result = await authClient.organization.removeTeamMember({
      teamId,
      userId,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Membre retiré de l'équipe.");
    router.refresh();
  }

  async function removeTeam(teamId: string) {
    setPending(teamId);
    const result = await authClient.organization.removeTeam({
      teamId,
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Équipe supprimée.");
    router.refresh();
  }

  async function deleteOrganization() {
    if (!window.confirm("Supprimer définitivement cette organisation ?"))
      return;
    setPending("delete-organization");
    const result = await authClient.organization.delete({
      organizationId: organization.id
    });
    setPending(null);
    if (result.error) return toast.error(errorMessage(result.error));
    toast.success("Organisation supprimée.");
    router.push("/app/organizations");
    router.refresh();
  }

  return (
    <div className="grid gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Informations</CardTitle>
          <CardDescription>
            Nom et identifiant public de l&apos;espace.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6">
            <OrganizationLogoUpload
              organizationId={organization.id}
              disabled={!canManage || !storageEnabled}
            />
            {!storageEnabled && (
              <p className="text-muted-foreground mt-2 text-xs">
                Activez Storage pour importer un logo.
              </p>
            )}
          </div>
          {billingEnabled && canManage ? (
            <Button className="mb-6" variant="outline" asChild>
              <Link href={`/app/organizations/${organization.id}/billing`}>
                Gérer la facturation
              </Link>
            </Button>
          ) : null}
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={updateOrganization}
          >
            <div className="space-y-2">
              <Label htmlFor="workspace-name">Nom</Label>
              <Input
                id="workspace-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={!canManage}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="workspace-slug">Slug</Label>
              <Input
                id="workspace-slug"
                value={slug}
                onChange={(event) => setSlug(event.target.value.toLowerCase())}
                disabled={!canManage}
              />
            </div>
            {canManage && (
              <Button
                className="w-fit"
                disabled={pending === "organization"}
                type="submit"
              >
                Enregistrer
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Membres</CardTitle>
          <CardDescription>
            Les droits sont contrôlés par les rôles natifs Better Auth.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {canManage && (
            <form
              className="flex flex-wrap items-end gap-3"
              onSubmit={inviteMember}
            >
              <div className="min-w-64 flex-1 space-y-2">
                <Label htmlFor="invite-email">Adresse email</Label>
                <Input
                  id="invite-email"
                  type="email"
                  value={inviteEmail}
                  onChange={(event) => setInviteEmail(event.target.value)}
                  disabled={!emailEnabled}
                />
              </div>
              <Select
                value={inviteRole}
                onValueChange={(value) =>
                  setInviteRole(value as "member" | "admin")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="member">Membre</SelectItem>
                  <SelectItem value="admin">Administrateur</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="submit"
                disabled={!emailEnabled || pending === "invitation"}
              >
                {pending === "invitation" ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <UserPlus />
                )}{" "}
                Inviter
              </Button>
            </form>
          )}
          {!emailEnabled && canManage && (
            <p className="text-muted-foreground text-sm">
              Activez Resend pour envoyer des invitations.
            </p>
          )}
          <div className="divide-y rounded-md border">
            {organization.members.map((member) => (
              <div
                className="flex flex-wrap items-center gap-3 p-4"
                key={member.id}
              >
                <div className="min-w-52 flex-1">
                  <p className="font-medium">{member.user.name}</p>
                  {member.user.email && (
                    <p className="text-muted-foreground text-sm">
                      {member.user.email}
                    </p>
                  )}
                </div>
                <Badge variant="outline">{member.role}</Badge>
                {canManage && !member.role.split(",").includes("owner") && (
                  <>
                    <Select
                      value={member.role.includes("admin") ? "admin" : "member"}
                      onValueChange={(value) =>
                        updateRole(member.id, value as "member" | "admin")
                      }
                    >
                      <SelectTrigger size="sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="member">Membre</SelectItem>
                        <SelectItem value="admin">Administrateur</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Retirer le membre"
                      disabled={
                        pending === member.id || member.userId === currentUserId
                      }
                      onClick={() => removeMember(member.id)}
                    >
                      <Trash2 />
                    </Button>
                  </>
                )}
              </div>
            ))}
          </div>
          {!!organization.invitations.length && (
            <div className="space-y-2">
              <h3 className="font-medium">Invitations en attente</h3>
              {organization.invitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center gap-3 rounded-md border p-3 text-sm"
                >
                  <span className="flex-1">
                    {invitation.email} · {invitation.role}
                  </span>
                  {canManage && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={pending === invitation.id}
                      onClick={() => cancelInvitation(invitation.id)}
                    >
                      Annuler
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Équipes</CardTitle>
          <CardDescription>
            Regroupez les membres au sein de cette organisation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {canManage && (
            <form className="flex gap-3" onSubmit={createTeam}>
              <Input
                value={teamName}
                onChange={(event) => setTeamName(event.target.value)}
                placeholder="Nom de l'équipe"
              />
              <Button type="submit" disabled={pending === "team"}>
                <Plus /> Créer
              </Button>
            </form>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            {organization.teams.map((team) => {
              const available = organization.members.filter(
                (member) =>
                  !team.teamMembers.some(
                    (teamMember) => teamMember.userId === member.userId
                  )
              );
              return (
                <div className="space-y-3 rounded-lg border p-4" key={team.id}>
                  <div className="flex items-center">
                    <h3 className="flex-1 font-semibold">{team.name}</h3>
                    {canManage && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Supprimer l'équipe"
                        onClick={() => removeTeam(team.id)}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                  {team.teamMembers.map((teamMember) => (
                    <div
                      className="flex items-center gap-2 text-sm"
                      key={teamMember.id}
                    >
                      <span className="flex-1">{teamMember.user.name}</span>
                      {canManage && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            removeTeamMember(team.id, teamMember.userId)
                          }
                        >
                          Retirer
                        </Button>
                      )}
                    </div>
                  ))}
                  {canManage && available.length > 0 && (
                    <Select
                      onValueChange={(userId) => addTeamMember(team.id, userId)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Ajouter un membre" />
                      </SelectTrigger>
                      <SelectContent>
                        {available.map((member) => (
                          <SelectItem key={member.userId} value={member.userId}>
                            {member.user.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {isOwner && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>Zone dangereuse</CardTitle>
            <CardDescription>
              La suppression retire définitivement membres, équipes et
              invitations.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button
              variant="destructive"
              disabled={pending === "delete-organization"}
              onClick={deleteOrganization}
            >
              <Trash2 /> Supprimer l&apos;organisation
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
