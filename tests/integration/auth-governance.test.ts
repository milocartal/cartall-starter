import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/auth";
import { db } from "@/server/db";

const runId = randomUUID();
const adminEmail = `native-admin-${runId}@example.test`;
const targetEmail = `native-target-${runId}@example.test`;
const initialPassword = "Integration-password-123!";
let currentPassword = initialPassword;
let adminId = "";
let targetId = "";
let cookie = "";

function authRequest(
  path: string,
  body: unknown,
  requestCookie?: string,
  method = "POST"
) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method,
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        ...(requestCookie ? { cookie: requestCookie } : {})
      },
      body: method === "GET" ? undefined : JSON.stringify(body)
    })
  );
}

async function signUp(name: string, email: string) {
  const response = await authRequest("/sign-up/email", {
    name,
    email,
    password: initialPassword
  });
  expect(response.status).toBe(200);
  return db.user.findUniqueOrThrow({ where: { email } });
}

beforeAll(async () => {
  const [adminUser, targetUser] = await Promise.all([
    signUp("Native admin", adminEmail),
    signUp("Native target", targetEmail)
  ]);
  adminId = adminUser.id;
  targetId = targetUser.id;
  await db.user.update({ where: { id: adminId }, data: { role: "admin" } });

  const signInResponse = await authRequest("/sign-in/email", {
    email: adminEmail,
    password: initialPassword
  });
  expect(signInResponse.status).toBe(200);
  cookie = signInResponse.headers
    .getSetCookie()
    .map((value) => value.split(";", 1)[0])
    .join("; ");
  expect(cookie).not.toBe("");
});

afterAll(async () => {
  await db.article.deleteMany({ where: { authorId: adminId } });
  await db.auditLog.deleteMany({
    where: {
      OR: [{ actorId: adminId }, { resourceId: { in: [adminId, targetId] } }]
    }
  });
  await db.user.deleteMany({ where: { id: { in: [adminId, targetId] } } });
  await db.$disconnect();
});

describe("native Better Auth governance and settings", () => {
  it("audits a successful native admin mutation", async () => {
    const response = await authRequest(
      "/admin/set-role",
      { userId: targetId, role: "admin" },
      cookie
    );
    expect(response.status).toBe(200);

    await expect(
      db.auditLog.findFirst({
        where: {
          actorId: adminId,
          action: "user.role.update",
          resourceId: targetId
        }
      })
    ).resolves.toMatchObject({ resourceType: "user" });
  });

  it("applies the self-demotion restriction to the native endpoint", async () => {
    const response = await authRequest(
      "/admin/set-role",
      { userId: adminId, role: "user" },
      cookie
    );
    expect(response.status).toBe(400);
    await expect(
      db.user.findUniqueOrThrow({ where: { id: adminId } })
    ).resolves.toMatchObject({ role: "admin" });
  });

  it("updates profile and persisted preferences through the native API", async () => {
    const response = await authRequest(
      "/update-user",
      { name: "Updated native admin", theme: "dark", locale: "en-US" },
      cookie
    );
    expect(response.status).toBe(200);
    await expect(
      db.user.findUniqueOrThrow({ where: { id: adminId } })
    ).resolves.toMatchObject({
      name: "Updated native admin",
      theme: "dark",
      locale: "en-US"
    });
  });

  it("lists and revokes an active session through native APIs", async () => {
    const extraToken = `extra-${randomUUID()}`;
    await db.session.create({
      data: {
        token: extraToken,
        userId: adminId,
        expiresAt: new Date(Date.now() + 60_000)
      }
    });

    const listResponse = await authRequest(
      "/list-sessions",
      undefined,
      cookie,
      "GET"
    );
    expect(listResponse.status).toBe(200);
    const sessions = (await listResponse.json()) as Array<{ token: string }>;
    expect(sessions.some((session) => session.token === extraToken)).toBe(true);

    const revokeResponse = await authRequest(
      "/revoke-session",
      { token: extraToken },
      cookie
    );
    expect(revokeResponse.status).toBe(200);
    await expect(
      db.session.findUnique({ where: { token: extraToken } })
    ).resolves.toBeNull();
  });

  it("changes the password and accepts the new credential", async () => {
    const newPassword = "Updated-integration-password-456!";
    const response = await authRequest(
      "/change-password",
      { currentPassword, newPassword, revokeOtherSessions: false },
      cookie
    );
    expect(response.status).toBe(200);
    currentPassword = newPassword;

    const signInResponse = await authRequest("/sign-in/email", {
      email: adminEmail,
      password: currentPassword
    });
    expect(signInResponse.status).toBe(200);
  });

  it("refuses account deletion while the user owns articles", async () => {
    await db.article.create({
      data: {
        title: `Owned article ${runId}`,
        slug: `owned-article-${runId}`,
        authorId: adminId
      }
    });

    const response = await authRequest(
      "/delete-user",
      { password: currentPassword },
      cookie
    );
    expect(response.status).toBe(400);
    await expect(
      db.user.findUnique({ where: { id: adminId } })
    ).resolves.not.toBeNull();
  });
});
