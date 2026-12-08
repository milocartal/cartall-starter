import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/auth";
import { createCaller } from "@/server/api/root";
import { db } from "@/server/db";
import {
  canManageStoredFile,
  canReadStoredFile,
  listFiles
} from "@/modules/storage/server/storage.service";

const runId = randomUUID();
const password = "Organization-integration-123!";
const ownerEmail = `org-owner-${runId}@example.test`;
const memberEmail = `org-member-${runId}@example.test`;
let ownerId = "";
let memberId = "";
let ownerCookie = "";
let memberCookie = "";
let ownerOrganizationId = "";
let memberOrganizationId = "";

function authRequest(path: string, body: unknown, cookie?: string) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-forwarded-for": "127.0.0.3",
        ...(cookie ? { cookie } : {})
      },
      body: JSON.stringify(body)
    })
  );
}

async function createAuthenticatedUser(name: string, email: string) {
  const signUp = await authRequest("/sign-up/email", {
    name,
    email,
    password
  });
  expect(signUp.status).toBe(200);
  const user = await db.user.findUniqueOrThrow({ where: { email } });
  const signIn = await authRequest("/sign-in/email", { email, password });
  expect(signIn.status).toBe(200);
  const cookie = signIn.headers
    .getSetCookie()
    .map((value) => value.split(";", 1)[0])
    .join("; ");
  return { user, cookie };
}

async function callerFor(userId: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  const session = await db.session.findFirstOrThrow({ where: { userId } });
  return createCaller({
    db,
    headers: new Headers(),
    requestId: randomUUID(),
    session: { user, session }
  });
}

beforeAll(async () => {
  const [owner, member] = await Promise.all([
    createAuthenticatedUser("Organization owner", ownerEmail),
    createAuthenticatedUser("Organization member", memberEmail)
  ]);
  ownerId = owner.user.id;
  memberId = member.user.id;
  ownerCookie = owner.cookie;
  memberCookie = member.cookie;

  const ownerOrganization = await authRequest(
    "/organization/create",
    { name: "Owner workspace", slug: `owner-${runId}` },
    ownerCookie
  );
  expect(ownerOrganization.status).toBe(200);
  ownerOrganizationId = ((await ownerOrganization.json()) as { id: string }).id;

  const memberOrganization = await authRequest(
    "/organization/create",
    { name: "Member workspace", slug: `member-${runId}` },
    memberCookie
  );
  expect(memberOrganization.status).toBe(200);
  memberOrganizationId = ((await memberOrganization.json()) as { id: string })
    .id;
});

afterAll(async () => {
  await db.organization.deleteMany({
    where: { id: { in: [ownerOrganizationId, memberOrganizationId] } }
  });
  await db.user.deleteMany({ where: { id: { in: [ownerId, memberId] } } });
  await db.$disconnect();
});

describe("organization and team isolation", () => {
  it("records the actual organization and resource for native creation", async () => {
    await expect(
      db.auditLog.findFirst({
        where: {
          actorId: ownerId,
          action: "organization.create",
          organizationId: ownerOrganizationId,
          resourceId: ownerOrganizationId
        }
      })
    ).resolves.toMatchObject({ resourceType: "organization" });
  });

  it("blocks deletion for a sole organization owner", async () => {
    const response = await authRequest(
      "/delete-user",
      { password },
      memberCookie
    );
    expect(response.status).toBe(400);
    await expect(
      db.user.findUnique({ where: { id: memberId } })
    ).resolves.not.toBeNull();
  });

  it("rejects access to another organization through native and tRPC APIs", async () => {
    const nativeResponse = await authRequest(
      "/organization/update",
      {
        organizationId: ownerOrganizationId,
        data: { name: "Cross-tenant update" }
      },
      memberCookie
    );
    expect(nativeResponse.status).toBe(400);

    const memberCaller = await callerFor(memberId);
    await expect(
      memberCaller.organization.workspace({
        organizationId: ownerOrganizationId
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("accepts an invitation and grants only member permissions", async () => {
    const invitation = await db.invitation.create({
      data: {
        organizationId: ownerOrganizationId,
        email: memberEmail,
        role: "member",
        status: "pending",
        expiresAt: new Date(Date.now() + 60_000),
        inviterId: ownerId
      }
    });

    const acceptResponse = await authRequest(
      "/organization/accept-invitation",
      { invitationId: invitation.id },
      memberCookie
    );
    expect(acceptResponse.status).toBe(200);

    const memberCaller = await callerFor(memberId);
    const workspace = await memberCaller.organization.workspace({
      organizationId: ownerOrganizationId
    });
    expect(workspace).toMatchObject({
      currentMember: { userId: memberId, role: "member" },
      permissions: {
        canReadMembers: true,
        canReadInvitations: false,
        canReadTeams: true,
        canManageMembers: false
      },
      organization: { invitations: [] }
    });
    expect(
      workspace.organization.members.every(
        (workspaceMember) => !("email" in workspaceMember.user)
      )
    ).toBe(true);

    await expect(
      memberCaller.organization.workspace({
        organizationId: memberOrganizationId
      })
    ).resolves.toMatchObject({
      permissions: { canReadInvitations: true, canManageMembers: true }
    });

    const updateResponse = await authRequest(
      "/organization/update",
      {
        organizationId: ownerOrganizationId,
        data: { name: "Forbidden member update" }
      },
      memberCookie
    );
    expect(updateResponse.status).toBe(403);
  });

  it("isolates teams and permits owner-managed membership", async () => {
    const teamResponse = await authRequest(
      "/organization/create-team",
      { name: "Delivery", organizationId: ownerOrganizationId },
      ownerCookie
    );
    expect(teamResponse.status).toBe(200);
    const teamId = ((await teamResponse.json()) as { id: string }).id;

    const addResponse = await authRequest(
      "/organization/add-team-member",
      { teamId, userId: memberId, organizationId: ownerOrganizationId },
      ownerCookie
    );
    expect(addResponse.status).toBe(200);
    await expect(
      db.teamMember.findUnique({
        where: { teamId_userId: { teamId, userId: memberId } }
      })
    ).resolves.toMatchObject({ teamId, userId: memberId });

    const memberCaller = await callerFor(memberId);
    const workspace = await memberCaller.organization.workspace({
      organizationId: ownerOrganizationId
    });
    const deliveryTeam = workspace.organization.teams.find(
      (team) => team.id === teamId
    );
    expect(deliveryTeam).toBeDefined();
    expect(
      deliveryTeam?.teamMembers.every(
        (teamMember) => !("email" in teamMember.user)
      )
    ).toBe(true);

    await expect(
      db.auditLog.findFirst({
        where: {
          actorId: ownerId,
          action: "organization.team.create",
          organizationId: ownerOrganizationId,
          resourceId: teamId
        }
      })
    ).resolves.toMatchObject({ resourceType: "team" });

    const crossTenantAdd = await authRequest(
      "/organization/add-team-member",
      { teamId, userId: memberId, organizationId: memberOrganizationId },
      memberCookie
    );
    expect(crossTenantAdd.status).not.toBe(200);
  });

  it("isolates private files while sharing organization files with members", async () => {
    const personalFile = await db.file.create({
      data: {
        key: `tests/${runId}/personal.png`,
        name: "personal.png",
        mimeType: "image/png",
        detectedMimeType: "image/png",
        size: 1,
        status: "READY",
        ownerId
      }
    });
    const organizationFile = await db.file.create({
      data: {
        key: `tests/${runId}/organization.png`,
        name: "organization.png",
        mimeType: "image/png",
        detectedMimeType: "image/png",
        size: 1,
        status: "READY",
        ownerId,
        organizationId: ownerOrganizationId
      }
    });
    const avatarFile = await db.file.create({
      data: {
        key: `tests/${runId}/avatar.png`,
        name: "avatar.png",
        mimeType: "image/png",
        detectedMimeType: "image/png",
        size: 1,
        status: "READY",
        purpose: "USER_AVATAR",
        ownerId
      }
    });
    const logoFile = await db.file.create({
      data: {
        key: `tests/${runId}/logo.png`,
        name: "logo.png",
        mimeType: "image/png",
        detectedMimeType: "image/png",
        size: 1,
        status: "READY",
        purpose: "ORGANIZATION_LOGO",
        ownerId,
        organizationId: ownerOrganizationId
      }
    });
    try {
      await expect(canReadStoredFile(memberId, personalFile)).resolves.toBe(
        false
      );
      await expect(canReadStoredFile(memberId, organizationFile)).resolves.toBe(
        true
      );
      await expect(
        canManageStoredFile(memberId, organizationFile)
      ).resolves.toBe(false);
      await expect(
        canManageStoredFile(ownerId, organizationFile)
      ).resolves.toBe(true);
      await expect(canReadStoredFile(memberId, avatarFile)).resolves.toBe(true);
      await expect(canManageStoredFile(memberId, avatarFile)).resolves.toBe(
        false
      );
      await expect(canReadStoredFile(memberId, logoFile)).resolves.toBe(true);
      await expect(
        listFiles(memberId, {
          organizationId: ownerOrganizationId,
          page: 1,
          pageSize: 20
        })
      ).resolves.toMatchObject({ total: 2 });
      await expect(
        listFiles(memberId, {
          organizationId: "organization-not-owned",
          page: 1,
          pageSize: 20
        })
      ).rejects.toMatchObject({ code: "FORBIDDEN" });
    } finally {
      await db.file.deleteMany({
        where: {
          id: {
            in: [
              personalFile.id,
              organizationFile.id,
              avatarFile.id,
              logoFile.id
            ]
          }
        }
      });
    }
  });
});
