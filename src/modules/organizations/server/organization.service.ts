import "server-only";

import { TRPCError } from "@trpc/server";
import type { Member, PrismaClient } from "@/generated/prisma";
import { hasOrganizationPermission } from "@/modules/organizations/permissions";
import { db } from "@/server/db";

type OrganizationClient = Pick<
  PrismaClient,
  "organization" | "invitation" | "member" | "team"
>;

function requireWorkspacePermission(
  member: Member,
  action: "read" | "readMembers" | "readInvitations" | "readTeams"
) {
  if (
    !hasOrganizationPermission(member.role, {
      workspace: [action]
    })
  ) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
}

export async function getOrganizationWorkspace(
  organizationId: string,
  member: Member,
  client: OrganizationClient = db
) {
  requireWorkspacePermission(member, "read");
  const canReadMembers = hasOrganizationPermission(member.role, {
    workspace: ["readMembers"]
  });
  const canReadInvitations = hasOrganizationPermission(member.role, {
    workspace: ["readInvitations"]
  });
  const canReadTeams = hasOrganizationPermission(member.role, {
    workspace: ["readTeams"]
  });
  const canManageMembers = hasOrganizationPermission(member.role, {
    member: ["update"]
  });

  const [organization, members, invitations, teams] = await Promise.all([
    client.organization.findUnique({
      where: { id: organizationId },
      select: {
        id: true,
        name: true,
        slug: true,
        logo: true,
        createdAt: true
      }
    }),
    canReadMembers
      ? canManageMembers
        ? client.member.findMany({
            where: { organizationId },
            select: {
              id: true,
              userId: true,
              role: true,
              createdAt: true,
              user: {
                select: { id: true, name: true, image: true, email: true }
              }
            },
            orderBy: { createdAt: "asc" }
          })
        : client.member.findMany({
            where: { organizationId },
            select: {
              id: true,
              userId: true,
              role: true,
              createdAt: true,
              user: { select: { id: true, name: true, image: true } }
            },
            orderBy: { createdAt: "asc" }
          })
      : Promise.resolve([]),
    canReadInvitations
      ? client.invitation.findMany({
          where: { organizationId, status: "pending" },
          select: {
            id: true,
            email: true,
            role: true,
            teamId: true,
            status: true,
            expiresAt: true,
            createdAt: true
          },
          orderBy: { createdAt: "desc" }
        })
      : Promise.resolve([]),
    canReadTeams
      ? canManageMembers
        ? client.team.findMany({
            where: { organizationId },
            select: {
              id: true,
              name: true,
              organizationId: true,
              createdAt: true,
              updatedAt: true,
              teamMembers: {
                select: {
                  id: true,
                  userId: true,
                  createdAt: true,
                  user: { select: { id: true, name: true, email: true } }
                }
              }
            },
            orderBy: { createdAt: "asc" }
          })
        : client.team.findMany({
            where: { organizationId },
            select: {
              id: true,
              name: true,
              organizationId: true,
              createdAt: true,
              updatedAt: true,
              teamMembers: {
                select: {
                  id: true,
                  userId: true,
                  createdAt: true,
                  user: { select: { id: true, name: true } }
                }
              }
            },
            orderBy: { createdAt: "asc" }
          })
      : Promise.resolve([])
  ]);
  if (!organization) throw new TRPCError({ code: "NOT_FOUND" });

  return {
    organization: {
      ...organization,
      members,
      invitations,
      teams
    },
    currentMember: member,
    permissions: {
      canReadMembers,
      canReadInvitations,
      canReadTeams,
      canManageMembers
    }
  };
}

export async function findValidInvitationForSignUp(
  invitationId: string | null | undefined,
  email: string | null | undefined,
  client: OrganizationClient = db
) {
  if (!invitationId || !email) return null;
  return client.invitation.findFirst({
    where: {
      id: invitationId,
      email: { equals: email, mode: "insensitive" },
      status: "pending",
      expiresAt: { gt: new Date() }
    },
    select: { id: true, email: true, organizationId: true, expiresAt: true }
  });
}

export async function findSoleOwnedOrganizations(
  userId: string,
  client: OrganizationClient = db
) {
  const memberships = await client.member.findMany({
    where: { userId },
    select: {
      organization: {
        select: {
          id: true,
          name: true,
          members: { select: { userId: true, role: true } }
        }
      },
      role: true
    }
  });

  return memberships
    .filter(({ role }) =>
      role
        .split(",")
        .map((value) => value.trim())
        .includes("owner")
    )
    .filter(({ organization }) => {
      const otherOwners = organization.members.filter(
        (candidate) =>
          candidate.userId !== userId &&
          candidate.role
            .split(",")
            .map((value) => value.trim())
            .includes("owner")
      );
      return otherOwners.length === 0;
    })
    .map(({ organization }) => ({
      id: organization.id,
      name: organization.name
    }));
}
