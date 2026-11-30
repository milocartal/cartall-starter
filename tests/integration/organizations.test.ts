import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/auth";
import { createCaller } from "@/server/api/root";
import { db } from "@/server/db";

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
    await expect(
      memberCaller.organization.workspace({
        organizationId: ownerOrganizationId
      })
    ).resolves.toMatchObject({
      currentMember: { userId: memberId, role: "member" }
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

    const crossTenantAdd = await authRequest(
      "/organization/add-team-member",
      { teamId, userId: memberId, organizationId: memberOrganizationId },
      memberCookie
    );
    expect(crossTenantAdd.status).not.toBe(200);
  });
});
