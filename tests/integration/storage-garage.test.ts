import { randomUUID } from "node:crypto";
import {
  GetObjectCommand,
  PutBucketCorsCommand,
  S3Client
} from "@aws-sdk/client-s3";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const garageEnabled = process.env.STORAGE_S3_INTEGRATION === "true";
const describeGarage = garageEnabled ? describe : describe.skip;
const runId = randomUUID();
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
  "base64"
);

let db: (typeof import("@/server/db"))["db"];
let storage: typeof import("@/modules/storage/server/storage.service");
let s3: S3Client;
let userId = "";
const createdFileIds: string[] = [];

async function putSigned(
  signed: Awaited<ReturnType<typeof storage.createUpload>>,
  bytes: Uint8Array
) {
  const response = await fetch(signed.uploadUrl, {
    method: "PUT",
    headers: signed.headers,
    body: Buffer.from(bytes)
  });
  if (!response.ok) {
    throw new Error(`Garage PUT ${response.status}: ${await response.text()}`);
  }
  return response;
}

describeGarage("storage with a real Garage server", () => {
  beforeAll(async () => {
    Object.assign(process.env, {
      STORAGE_PROVIDER: "s3",
      S3_ENDPOINT: process.env.S3_ENDPOINT ?? "http://127.0.0.1:3900",
      S3_REGION: "garage",
      S3_BUCKET: "cartall-test",
      S3_ACCESS_KEY_ID: "GK00000000000000000000000000000000",
      S3_SECRET_ACCESS_KEY: "garage-integration-secret-key",
      S3_FORCE_PATH_STYLE: "true",
      STORAGE_MAX_FILE_SIZE_MB: "1",
      STORAGE_MAX_CONCURRENT_VALIDATIONS: "1",
      STORAGE_USER_MAX_FILES: "2",
      STORAGE_USER_MAX_BYTES_MB: "1",
      NEXT_PUBLIC_APP_URL: "http://localhost:3000"
    });

    ({ db } = await import("@/server/db"));
    storage = await import("@/modules/storage/server/storage.service");
    s3 = new S3Client({
      endpoint: process.env.S3_ENDPOINT,
      region: process.env.S3_REGION,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.S3_ACCESS_KEY_ID!,
        secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!
      }
    });
    await s3.send(
      new PutBucketCorsCommand({
        Bucket: process.env.S3_BUCKET,
        CORSConfiguration: {
          CORSRules: [
            {
              AllowedOrigins: ["http://localhost:3000"],
              AllowedMethods: ["PUT"],
              AllowedHeaders: ["content-type"],
              MaxAgeSeconds: 300
            }
          ]
        }
      })
    );
    await expect(storage.verifyStorageCors()).resolves.toEqual({
      origin: "http://localhost:3000",
      valid: true
    });
    const user = await db.user.create({
      data: {
        name: "Garage integration",
        email: `storage-${runId}@example.test`
      }
    });
    userId = user.id;
  }, 30_000);

  afterAll(async () => {
    for (const fileId of createdFileIds) {
      await storage.deleteFile(userId, fileId).catch(() => undefined);
    }
    if (db && userId) {
      await db.file.deleteMany({ where: { ownerId: userId } });
      await db.user.deleteMany({ where: { id: userId } });
      await db.$disconnect();
    }
    s3?.destroy();
  });

  it("publishes only the bytes copied from the validated temporary object", async () => {
    const signed = await storage.createUpload(userId, {
      name: "avatar.png",
      mimeType: "image/png",
      size: png.byteLength,
      purpose: "USER_AVATAR"
    });
    createdFileIds.push(signed.fileId);
    await expect(putSigned(signed, png)).resolves.toMatchObject({ ok: true });

    const [first, second] = await Promise.allSettled([
      storage.completeUpload(userId, signed.fileId),
      storage.completeUpload(userId, signed.fileId)
    ]);
    expect([first.status, second.status].sort()).toEqual([
      "fulfilled",
      "rejected"
    ]);

    const file = await db.file.findUniqueOrThrow({
      where: { id: signed.fileId }
    });
    expect(file.status).toBe("READY");
    expect(file.key.startsWith("final/")).toBe(true);
    expect(file.temporaryKey?.startsWith("temporary/")).toBe(true);

    const changedBytes = Buffer.alloc(png.byteLength, 0x61);
    await expect(putSigned(signed, changedBytes)).resolves.toMatchObject({
      ok: true
    });
    const finalObject = await s3.send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: file.key })
    );
    const finalBytes = await finalObject.Body!.transformToByteArray();
    expect(Buffer.from(finalBytes)).toEqual(png);
  });

  it("rejects spoofed bytes and enforces the configured user quota", async () => {
    const spoofed = await storage.createUpload(userId, {
      name: "spoofed.png",
      mimeType: "image/png",
      size: png.byteLength,
      purpose: "GENERIC"
    });
    createdFileIds.push(spoofed.fileId);
    await expect(
      putSigned(spoofed, Buffer.alloc(png.byteLength, 0x62))
    ).resolves.toMatchObject({ ok: true });
    await expect(
      storage.completeUpload(userId, spoofed.fileId)
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    const secondSlot = await storage.createUpload(userId, {
      name: "second-slot.png",
      mimeType: "image/png",
      size: png.byteLength,
      purpose: "GENERIC"
    });
    createdFileIds.push(secondSlot.fileId);

    await expect(
      storage.createUpload(userId, {
        name: "over-quota.png",
        mimeType: "image/png",
        size: png.byteLength,
        purpose: "GENERIC"
      })
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });

  it("replays maintenance safely without deleting database rows first", async () => {
    const future = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const first = await storage.cleanupStorage(future);
    expect(first.deleted + first.temporaryObjects).toBeGreaterThan(0);
    await expect(storage.cleanupStorage(future)).resolves.toEqual({
      deleted: 0,
      pending: 0,
      temporaryObjects: 0
    });
  });

  it("stores a server-generated PDF directly under a verified final key", async () => {
    const pdf = Buffer.from(
      "%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<<>>\n%%EOF"
    );
    const file = await storage.storeServerGeneratedFile(userId, {
      name: "generated.pdf",
      mimeType: "application/pdf",
      bytes: pdf
    });
    createdFileIds.push(file.id);
    expect(file).toMatchObject({
      status: "READY",
      detectedMimeType: "application/pdf"
    });
    const stored = await s3.send(
      new GetObjectCommand({ Bucket: process.env.S3_BUCKET, Key: file.key })
    );
    expect(Buffer.from(await stored.Body!.transformToByteArray())).toEqual(pdf);
  });
});
