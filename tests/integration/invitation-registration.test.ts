import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const runId = randomUUID();
const inviterEmail = `inviter-${runId}@example.test`;
const invitedEmail = `invited-${runId}@example.test`;
const password = "Invitation-integration-123!";
let auth: (typeof import("@/auth"))["auth"];
let db: (typeof import("@/server/db"))["db"];
let inviterId = "";
let invitedId = "";
let organizationId = "";
let invitationId = "";

function authRequest(
  path: string,
  body: unknown,
  cookie?: string,
  invitationHeader?: string
) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-forwarded-for": "127.0.0.4",
        ...(cookie ? { cookie } : {}),
        ...(invitationHeader ? { "x-invitation-id": invitationHeader } : {})
      },
      body: JSON.stringify(body)
    })
  );
}

beforeAll(async () => {
  process.env.AUTH_REGISTRATION = "invitation";
  ({ auth } = await import("@/auth"));
  ({ db } = await import("@/server/db"));

  const inviter = await db.user.create({
    data: {
      name: "Invitation owner",
      email: inviterEmail,
      emailVerified: true
    }
  });
  inviterId = inviter.id;
  const organization = await db.organization.create({
    data: {
      name: "Invitation workspace",
      slug: `invitation-${runId}`,
      members: {
        create: { userId: inviter.id, role: "owner" }
      }
    }
  });
  organizationId = organization.id;
  const invitation = await db.invitation.create({
    data: {
      organizationId,
      inviterId,
      email: invitedEmail,
      role: "member",
      status: "pending",
      expiresAt: new Date(Date.now() + 60_000)
    }
  });
  invitationId = invitation.id;
});

afterAll(async () => {
  await db.organization.deleteMany({ where: { id: organizationId } });
  await db.user.deleteMany({
    where: { id: { in: [inviterId, invitedId].filter(Boolean) } }
  });
  await db.$disconnect();
});

describe("invitation-only registration", () => {
  it("rejects missing, unknown and email-mismatched invitations", async () => {
    const body = {
      name: "Invited user",
      email: invitedEmail,
      password
    };
    await expect(authRequest("/sign-up/email", body)).resolves.toMatchObject({
      status: 403
    });
    await expect(
      authRequest("/sign-up/email", body, undefined, randomUUID())
    ).resolves.toMatchObject({ status: 403 });
    await expect(
      authRequest(
        "/sign-up/email",
        { ...body, email: `wrong-${invitedEmail}` },
        undefined,
        invitationId
      )
    ).resolves.toMatchObject({ status: 403 });
  });

  it("creates the invited account and accepts the invitation", async () => {
    const signUp = await authRequest(
      "/sign-up/email",
      { name: "Invited user", email: invitedEmail, password },
      undefined,
      invitationId
    );
    expect(signUp.status).toBe(200);
    invitedId = (
      await db.user.findUniqueOrThrow({ where: { email: invitedEmail } })
    ).id;

    const signIn = await authRequest("/sign-in/email", {
      email: invitedEmail,
      password
    });
    expect(signIn.status).toBe(200);
    const cookie = signIn.headers
      .getSetCookie()
      .map((value) => value.split(";", 1)[0])
      .join("; ");

    const accept = await authRequest(
      "/organization/accept-invitation",
      { invitationId },
      cookie
    );
    expect(accept.status).toBe(200);
    await expect(
      db.member.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: invitedId }
        }
      })
    ).resolves.toMatchObject({ role: "member" });
  });
});
