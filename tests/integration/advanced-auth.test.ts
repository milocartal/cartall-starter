import { createHmac, randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { auth } from "@/auth";
import { db } from "@/server/db";

const enabled = process.env.AUTH_TWO_FACTOR_ENABLED === "true";
const runId = randomUUID();
const email = `advanced-auth-${runId}@example.test`;
const password = "Advanced-auth-integration-123!";
let userId = "";
let sessionCookie = "";

function request(
  path: string,
  body?: unknown,
  cookie?: string,
  method = "POST"
) {
  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method,
      headers: {
        origin: "http://localhost:3000",
        "content-type": "application/json",
        "x-forwarded-for": "127.0.0.8",
        ...(cookie ? { cookie } : {})
      },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {})
    })
  );
}

function cookies(response: Response) {
  return response.headers
    .getSetCookie()
    .map((value) => value.split(";", 1)[0])
    .join("; ");
}

function decodeBase32(value: string) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const character of value.toUpperCase().replace(/=+$/, "")) {
    const index = alphabet.indexOf(character);
    if (index < 0) throw new Error("Invalid base32 secret");
    bits += index.toString(2).padStart(5, "0");
  }
  const bytes: number[] = [];
  for (let index = 0; index + 8 <= bits.length; index += 8) {
    bytes.push(Number.parseInt(bits.slice(index, index + 8), 2));
  }
  return Buffer.from(bytes);
}

function totp(secret: string, timestamp = Date.now()) {
  const counter = BigInt(Math.floor(timestamp / 30_000));
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(counter);
  const digest = createHmac("sha1", decodeBase32(secret))
    .update(message)
    .digest();
  const offset = digest[digest.length - 1]! & 0x0f;
  const binary =
    (((digest[offset]! & 0x7f) << 24) |
      (digest[offset + 1]! << 16) |
      (digest[offset + 2]! << 8) |
      digest[offset + 3]!) >>>
    0;
  return String(binary % 1_000_000).padStart(6, "0");
}

beforeAll(async () => {
  if (!enabled) return;
  const signUp = await request("/sign-up/email", {
    name: "Advanced auth",
    email,
    password
  });
  expect(signUp.status).toBe(200);
  userId = (await db.user.findUniqueOrThrow({ where: { email } })).id;
  const signIn = await request("/sign-in/email", { email, password });
  expect(signIn.status).toBe(200);
  sessionCookie = cookies(signIn);
});

afterAll(async () => {
  if (userId) await db.user.delete({ where: { id: userId } });
  await db.$disconnect();
});

describe.runIf(enabled)("advanced Better Auth factors", () => {
  it("enrolls and verifies TOTP before requiring it on the next sign-in", async () => {
    const enrollment = await request(
      "/two-factor/enable",
      { password, method: "totp" },
      sessionCookie
    );
    expect(enrollment.status).toBe(200);
    const data = (await enrollment.json()) as {
      totpURI: string;
      backupCodes: string[];
    };
    expect(data.backupCodes.length).toBeGreaterThanOrEqual(6);
    const secret = new URL(data.totpURI).searchParams.get("secret");
    expect(secret).toBeTruthy();

    const verify = await request(
      "/two-factor/verify-totp",
      { code: totp(secret!), trustDevice: false },
      sessionCookie
    );
    expect(verify.status).toBe(200);
    await expect(
      db.user.findUniqueOrThrow({ where: { id: userId } })
    ).resolves.toMatchObject({ twoFactorEnabled: true });

    await db.session.deleteMany({ where: { userId } });
    const signIn = await request("/sign-in/email", { email, password });
    expect(signIn.status).toBe(200);
    await expect(signIn.json()).resolves.toMatchObject({
      twoFactorRedirect: true
    });

    const challengeCookie = cookies(signIn);
    const challenge = await request(
      "/two-factor/verify-totp",
      { code: totp(secret!), trustDevice: false },
      challengeCookie
    );
    expect(challenge.status).toBe(200);
    expect(cookies(challenge)).toContain("better-auth.session_token=");

    await expect(
      db.auditLog.findFirst({
        where: {
          actorId: userId,
          action: "security.two-factor.enrollment-start",
          resourceId: userId
        }
      })
    ).resolves.toMatchObject({ resourceType: "user" });
  });

  it("does not expose passkey management without a session", async () => {
    const response = await request(
      "/passkey/list-user-passkeys",
      undefined,
      undefined,
      "GET"
    );
    expect(response.status).toBe(401);
  });
});
