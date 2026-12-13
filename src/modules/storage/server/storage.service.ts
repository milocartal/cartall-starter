import "server-only";
import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  CopyObjectCommand,
  DeleteObjectCommand,
  GetBucketCorsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { TRPCError } from "@trpc/server";
import type {
  File as StoredFile,
  FilePurpose,
  FileStatus,
  Prisma
} from "@/generated/prisma";
import { env } from "@/env";
import { db } from "@/server/db";
import { getStorageClient } from "./storage-client";
import {
  allowedFileTypes,
  validateFileContent,
  validateFileStream
} from "./validation";

type StorageDb = typeof db | Prisma.TransactionClient;

const quotaStatuses: FileStatus[] = ["PENDING", "VALIDATING", "READY"];
const validationLeaseMs = 5 * 60 * 1000;
const staleFileMs = 24 * 60 * 60 * 1000;

function requireStorage() {
  try {
    return getStorageClient();
  } catch {
    throw new TRPCError({
      code: "PRECONDITION_FAILED",
      message: "Le stockage est désactivé."
    });
  }
}

function safeName(name: string) {
  return path
    .basename(name)
    .replaceAll(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);
}

function copySource(bucket: string, key: string) {
  return [bucket, ...key.split("/")].map(encodeURIComponent).join("/");
}

async function organizationRole(
  userId: string,
  organizationId: string,
  client: StorageDb = db
) {
  return client.member.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { role: true }
  });
}

function isOrganizationManager(role: string | null | undefined) {
  return Boolean(
    role?.split(",").some((value) => value === "owner" || value === "admin")
  );
}

export async function canReadStoredFile(
  userId: string,
  file: Pick<
    StoredFile,
    "ownerId" | "organizationId" | "purpose" | "articleId"
  >,
  client: StorageDb = db
) {
  if (file.purpose === "USER_AVATAR") return true;
  if (file.purpose === "ARTICLE_IMAGE") {
    if (file.ownerId === userId) return true;
    if (!file.articleId) return false;
    return Boolean(
      await client.article.findFirst({
        where: { id: file.articleId, status: "PUBLISHED" },
        select: { id: true }
      })
    );
  }
  if (file.organizationId) {
    return Boolean(await organizationRole(userId, file.organizationId, client));
  }
  return file.ownerId === userId;
}

export async function canManageStoredFile(
  userId: string,
  file: Pick<StoredFile, "ownerId" | "organizationId" | "purpose">,
  client: StorageDb = db
) {
  if (file.organizationId) {
    const member = await organizationRole(userId, file.organizationId, client);
    return isOrganizationManager(member?.role);
  }
  return file.ownerId === userId;
}

async function assertPurposeScope(
  userId: string,
  purpose: FilePurpose,
  organizationId?: string,
  client: StorageDb = db
) {
  if (purpose === "USER_AVATAR" && organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Un avatar ne peut pas appartenir à une organisation."
    });
  }
  if (purpose === "ORGANIZATION_LOGO" && !organizationId) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Une organisation est requise."
    });
  }
  if (!organizationId) return;
  const member = await organizationRole(userId, organizationId, client);
  if (!member) throw new TRPCError({ code: "FORBIDDEN" });
  if (purpose === "ORGANIZATION_LOGO" && !isOrganizationManager(member.role)) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
}

async function enforceQuota(
  client: Prisma.TransactionClient,
  userId: string,
  organizationId: string | undefined,
  incomingSize: bigint,
  config: ReturnType<typeof requireStorage>["config"]
) {
  const scope = organizationId
    ? `organization:${organizationId}`
    : `user:${userId}`;
  await client.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${`storage-quota:${scope}`}))::text`;
  const where = organizationId
    ? { organizationId, status: { in: quotaStatuses } }
    : { ownerId: userId, organizationId: null, status: { in: quotaStatuses } };
  const usage = await client.file.aggregate({
    where,
    _count: { _all: true },
    _sum: { size: true }
  });
  const quota = organizationId ? config.organizationQuota : config.userQuota;
  if (
    usage._count._all + 1 > quota.files ||
    (usage._sum.size ?? BigInt(0)) + incomingSize > quota.bytes
  ) {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Quota de stockage dépassé."
    });
  }
}

export async function createUpload(
  userId: string,
  input: {
    name: string;
    mimeType: string;
    size: number;
    purpose: FilePurpose;
    organizationId?: string;
  }
) {
  const { client, config } = requireStorage();
  if (input.size > config.maxFileSize) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Fichier trop volumineux."
    });
  }
  if (!allowedFileTypes(input.purpose).has(input.mimeType)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Type de fichier non autorisé."
    });
  }

  const id = randomUUID();
  const scope = input.organizationId
    ? `organizations/${input.organizationId}`
    : `users/${userId}`;
  const year = new Date().getUTCFullYear();
  const temporaryKey = `temporary/${scope}/${id}`;
  const key = `final/${scope}/${year}/${id}-${safeName(input.name)}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const file = await db.$transaction(async (transaction) => {
    await assertPurposeScope(
      userId,
      input.purpose,
      input.organizationId,
      transaction
    );
    await enforceQuota(
      transaction,
      userId,
      input.organizationId,
      BigInt(input.size),
      config
    );
    return transaction.file.create({
      data: {
        id,
        key,
        temporaryKey,
        name: input.name,
        mimeType: input.mimeType,
        size: BigInt(input.size),
        purpose: input.purpose,
        ownerId: userId,
        organizationId: input.organizationId,
        expiresAt
      }
    });
  });

  try {
    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: temporaryKey,
        ContentType: input.mimeType,
        ContentLength: input.size,
        Metadata: { "upload-id": id }
      }),
      { expiresIn: 5 * 60 }
    );
    return {
      fileId: file.id,
      uploadUrl,
      expiresAt,
      headers: {
        "content-type": input.mimeType
      }
    };
  } catch (error) {
    await db.file.deleteMany({ where: { id, status: "PENDING" } });
    throw error;
  }
}

export async function storeServerGeneratedFile(
  userId: string,
  input: {
    name: string;
    mimeType: string;
    bytes: Uint8Array;
    organizationId?: string;
  }
) {
  const { client, config } = requireStorage();
  if (input.bytes.byteLength > config.maxFileSize) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Fichier trop volumineux."
    });
  }
  const validation = await validateFileContent({
    bytes: input.bytes,
    purpose: "GENERIC",
    declaredMimeType: input.mimeType,
    declaredSize: input.bytes.byteLength,
    maxFileSize: config.maxFileSize
  });
  const id = randomUUID();
  const scope = input.organizationId
    ? `organizations/${input.organizationId}`
    : `users/${userId}`;
  const key = `final/${scope}/${new Date().getUTCFullYear()}/${id}-${safeName(input.name)}`;
  await db.$transaction(async (transaction) => {
    await assertPurposeScope(
      userId,
      "GENERIC",
      input.organizationId,
      transaction
    );
    await enforceQuota(
      transaction,
      userId,
      input.organizationId,
      BigInt(input.bytes.byteLength),
      config
    );
    await transaction.file.create({
      data: {
        id,
        key,
        name: input.name,
        mimeType: input.mimeType,
        detectedMimeType: validation.detectedMimeType,
        size: BigInt(input.bytes.byteLength),
        checksum: validation.checksum,
        purpose: "GENERIC",
        status: "VALIDATING",
        validationToken: randomUUID(),
        validationLeaseUntil: new Date(Date.now() + validationLeaseMs),
        ownerId: userId,
        organizationId: input.organizationId
      }
    });
  });
  try {
    await client.send(
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
        Body: input.bytes,
        ContentType: validation.detectedMimeType,
        Metadata: { checksum: validation.checksum, "file-id": id }
      })
    );
    const head = await client.send(
      new HeadObjectCommand({ Bucket: config.bucket, Key: key })
    );
    if (
      head.ContentLength !== input.bytes.byteLength ||
      head.Metadata?.checksum !== validation.checksum ||
      head.Metadata?.["file-id"] !== id
    ) {
      throw new Error("Stored object verification failed");
    }
    return await db.file.update({
      where: { id },
      data: {
        status: "READY",
        completedAt: new Date(),
        validationToken: null,
        validationLeaseUntil: null
      }
    });
  } catch (error) {
    await client
      .send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }))
      .catch(() => undefined);
    await db.file.updateMany({
      where: { id, status: "VALIDATING" },
      data: {
        status: "FAILED",
        validationToken: null,
        validationLeaseUntil: null
      }
    });
    throw error;
  }
}

async function claimValidation(userId: string, fileId: string) {
  const { config } = requireStorage();
  const now = new Date();
  const token = randomUUID();
  return db.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT pg_advisory_xact_lock(hashtext('storage-validation-slots'))::text`;
    const file = await transaction.file.findUnique({ where: { id: fileId } });
    if (
      !file ||
      file.ownerId !== userId ||
      !(await canReadStoredFile(userId, file, transaction))
    ) {
      throw new TRPCError({ code: "NOT_FOUND" });
    }
    if (file.status === "READY") return { file, token: null };
    if (
      file.status === "VALIDATING" &&
      file.validationLeaseUntil &&
      file.validationLeaseUntil > now
    ) {
      throw new TRPCError({
        code: "CONFLICT",
        message: "Ce fichier est déjà en cours de validation."
      });
    }
    if (
      (file.status !== "PENDING" && file.status !== "VALIDATING") ||
      !file.temporaryKey ||
      !file.expiresAt ||
      file.expiresAt < now
    ) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Upload expiré ou non validable."
      });
    }
    const active = await transaction.file.count({
      where: {
        status: "VALIDATING",
        validationLeaseUntil: { gt: now },
        id: { not: file.id }
      }
    });
    if (active >= config.maxConcurrentValidations) {
      throw new TRPCError({
        code: "TOO_MANY_REQUESTS",
        message: "Trop de validations simultanées. Réessayez plus tard."
      });
    }
    const claimed = await transaction.file.updateMany({
      where: {
        id: file.id,
        status: file.status,
        validationToken: file.validationToken
      },
      data: {
        status: "VALIDATING",
        validationToken: token,
        validationLeaseUntil: new Date(now.getTime() + validationLeaseMs)
      }
    });
    if (claimed.count !== 1) {
      throw new TRPCError({ code: "CONFLICT" });
    }
    return {
      file: { ...file, status: "VALIDATING" as const, validationToken: token },
      token
    };
  });
}

export async function completeUpload(userId: string, fileId: string) {
  const { client, config } = requireStorage();
  const claim = await claimValidation(userId, fileId);
  if (!claim.token) return claim.file;
  const file = claim.file;
  const temporaryKey = file.temporaryKey!;

  try {
    const head = await client.send(
      new HeadObjectCommand({ Bucket: config.bucket, Key: temporaryKey })
    );
    if (
      head.ContentLength !== Number(file.size) ||
      head.ContentLength > config.maxFileSize ||
      head.Metadata?.["upload-id"] !== file.id ||
      !head.ETag
    ) {
      throw new Error("Invalid temporary object metadata");
    }
    const object = await client.send(
      new GetObjectCommand({
        Bucket: config.bucket,
        Key: temporaryKey,
        IfMatch: head.ETag
      })
    );
    if (!object.Body || !(Symbol.asyncIterator in object.Body)) {
      throw new Error("Unsupported object stream");
    }
    const validation = await validateFileStream({
      stream: object.Body as AsyncIterable<Uint8Array>,
      purpose: file.purpose,
      declaredMimeType: file.mimeType,
      declaredSize: Number(file.size),
      maxFileSize: config.maxFileSize
    });

    await client.send(
      new CopyObjectCommand({
        Bucket: config.bucket,
        Key: file.key,
        CopySource: copySource(config.bucket, temporaryKey),
        CopySourceIfMatch: head.ETag,
        ContentType: validation.detectedMimeType,
        MetadataDirective: "REPLACE",
        Metadata: {
          checksum: validation.checksum,
          "file-id": file.id
        }
      })
    );
    const finalHead = await client.send(
      new HeadObjectCommand({ Bucket: config.bucket, Key: file.key })
    );
    if (
      finalHead.ContentLength !== validation.bytesRead ||
      finalHead.Metadata?.checksum !== validation.checksum ||
      finalHead.Metadata?.["file-id"] !== file.id
    ) {
      throw new Error("Final object verification failed");
    }

    const completed = await db.file.updateMany({
      where: {
        id: file.id,
        status: "VALIDATING",
        validationToken: claim.token
      },
      data: {
        status: "READY",
        detectedMimeType: validation.detectedMimeType,
        checksum: validation.checksum,
        sourceEtag: head.ETag,
        completedAt: new Date(),
        validationToken: null,
        validationLeaseUntil: null
      }
    });
    if (completed.count !== 1) {
      await client.send(
        new DeleteObjectCommand({ Bucket: config.bucket, Key: file.key })
      );
      throw new TRPCError({
        code: "CONFLICT",
        message: "La validation a perdu son lease."
      });
    }
    await client
      .send(
        new DeleteObjectCommand({ Bucket: config.bucket, Key: temporaryKey })
      )
      .catch(() => undefined);
    return db.file.findUniqueOrThrow({ where: { id: file.id } });
  } catch (error) {
    await client
      .send(new DeleteObjectCommand({ Bucket: config.bucket, Key: file.key }))
      .catch(() => undefined);
    await db.file.updateMany({
      where: {
        id: file.id,
        status: "VALIDATING",
        validationToken: claim.token
      },
      data: {
        status: "FAILED",
        validationToken: null,
        validationLeaseUntil: null
      }
    });
    if (error instanceof TRPCError) throw error;
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Le contenu réel du fichier est invalide.",
      cause: error
    });
  }
}

export async function createDownloadUrl(userId: string, fileId: string) {
  const { client, config } = requireStorage();
  const file = await db.file.findUnique({ where: { id: fileId } });
  if (!file || file.status !== "READY") {
    throw new TRPCError({ code: "NOT_FOUND" });
  }
  if (!(await canReadStoredFile(userId, file))) {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: file.key,
      ResponseContentDisposition: `inline; filename="${safeName(file.name)}"`
    }),
    { expiresIn: 60 }
  );
}

export async function createPublicArticleImageUrl(fileId: string) {
  const { client, config } = requireStorage();
  const file = await db.file.findFirst({
    where: {
      id: fileId,
      status: "READY",
      purpose: "ARTICLE_IMAGE",
      article: { status: "PUBLISHED" }
    }
  });
  if (!file) throw new TRPCError({ code: "NOT_FOUND" });
  return getSignedUrl(
    client,
    new GetObjectCommand({
      Bucket: config.bucket,
      Key: file.key,
      ResponseContentDisposition: `inline; filename="${safeName(file.name)}"`
    }),
    { expiresIn: 60 }
  );
}

export async function listFiles(
  userId: string,
  input: {
    organizationId?: string;
    purpose?: FilePurpose;
    page: number;
    pageSize: number;
  }
) {
  if (input.organizationId) {
    const member = await organizationRole(userId, input.organizationId);
    if (!member) throw new TRPCError({ code: "FORBIDDEN" });
  }
  const where: Prisma.FileWhereInput = {
    ...(input.organizationId
      ? { organizationId: input.organizationId }
      : { ownerId: userId, organizationId: null }),
    ...(input.purpose ? { purpose: input.purpose } : {})
  };
  const [items, total] = await db.$transaction([
    db.file.findMany({
      where,
      select: {
        id: true,
        name: true,
        mimeType: true,
        detectedMimeType: true,
        size: true,
        status: true,
        purpose: true,
        createdAt: true,
        completedAt: true
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (input.page - 1) * input.pageSize,
      take: input.pageSize
    }),
    db.file.count({ where })
  ]);
  return { items, total, page: input.page, pageSize: input.pageSize };
}

export async function setUserAvatar(userId: string, fileId: string) {
  return db.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE`;
    const file = await transaction.file.findFirst({
      where: {
        id: fileId,
        ownerId: userId,
        organizationId: null,
        purpose: "USER_AVATAR",
        status: "READY",
        detectedMimeType: { startsWith: "image/" }
      }
    });
    if (!file) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Avatar invalide."
      });
    }
    await transaction.user.update({
      where: { id: userId },
      data: { avatarFileId: file.id, image: `/api/files/${file.id}` }
    });
    return { image: `/api/files/${file.id}` };
  });
}

export async function setOrganizationLogo(
  userId: string,
  organizationId: string,
  fileId: string
) {
  return db.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT id FROM organization WHERE id = ${organizationId} FOR UPDATE`;
    const member = await organizationRole(userId, organizationId, transaction);
    if (!isOrganizationManager(member?.role)) {
      throw new TRPCError({ code: "FORBIDDEN" });
    }
    const file = await transaction.file.findFirst({
      where: {
        id: fileId,
        organizationId,
        purpose: "ORGANIZATION_LOGO",
        status: "READY",
        detectedMimeType: { startsWith: "image/" }
      }
    });
    if (!file) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: "Logo invalide."
      });
    }
    await transaction.organization.update({
      where: { id: organizationId },
      data: { logoFileId: file.id, logo: `/api/files/${file.id}` }
    });
    return { logo: `/api/files/${file.id}` };
  });
}

async function deleteObjectKeys(
  file: Pick<StoredFile, "key" | "temporaryKey">
) {
  const { client, config } = requireStorage();
  if (file.temporaryKey) {
    await client.send(
      new DeleteObjectCommand({
        Bucket: config.bucket,
        Key: file.temporaryKey
      })
    );
  }
  await client.send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: file.key })
  );
}

async function finalizeFileDeletion(fileId: string) {
  return db.$transaction(async (transaction) => {
    await transaction.user.updateMany({
      where: { avatarFileId: fileId },
      data: { avatarFileId: null, image: null }
    });
    await transaction.organization.updateMany({
      where: { logoFileId: fileId },
      data: { logoFileId: null, logo: null }
    });
    return transaction.file.deleteMany({ where: { id: fileId } });
  });
}

async function claimFileDeletion(
  fileId: string,
  userId?: string
): Promise<StoredFile> {
  return db.$transaction(async (transaction) => {
    await transaction.$queryRaw`SELECT id FROM file WHERE id = ${fileId} FOR UPDATE`;
    const file = await transaction.file.findUnique({ where: { id: fileId } });
    if (!file) throw new TRPCError({ code: "NOT_FOUND" });
    if (userId && !(await canManageStoredFile(userId, file, transaction))) {
      throw new TRPCError({ code: "FORBIDDEN" });
    }
    if (file.status === "VALIDATING") {
      throw new TRPCError({
        code: "CONFLICT",
        message: "La validation du fichier est en cours."
      });
    }
    if (file.status !== "DELETING") {
      return transaction.file.update({
        where: { id: file.id },
        data: { status: "DELETING", deletionRequestedAt: new Date() }
      });
    }
    return file;
  });
}

export async function deleteFile(userId: string, fileId: string) {
  const file = await claimFileDeletion(fileId, userId);
  try {
    await deleteObjectKeys(file);
  } catch {
    return { success: false, pending: true };
  }
  try {
    await finalizeFileDeletion(file.id);
    return { success: true, pending: false };
  } catch {
    return { success: true, pending: true };
  }
}

async function clearExpiredTemporaryObjects(now: Date) {
  const { client, config } = requireStorage();
  const files = await db.file.findMany({
    where: {
      status: "READY",
      temporaryKey: { not: null },
      expiresAt: { lt: now }
    },
    take: 100,
    orderBy: { expiresAt: "asc" }
  });
  let count = 0;
  for (const file of files) {
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: config.bucket,
          Key: file.temporaryKey!
        })
      );
      const updated = await db.file.updateMany({
        where: {
          id: file.id,
          status: "READY",
          temporaryKey: file.temporaryKey
        },
        data: { temporaryKey: null, expiresAt: null }
      });
      count += updated.count;
    } catch {
      // The reference is intentionally retained for a later idempotent retry.
    }
  }
  return count;
}

export async function cleanupStorage(now = new Date()) {
  const temporaryObjects = await clearExpiredTemporaryObjects(now);
  const staleBefore = new Date(now.getTime() - staleFileMs);
  const candidates = await db.file.findMany({
    where: {
      OR: [
        { status: "DELETING" },
        { status: "PENDING", expiresAt: { lt: now } },
        { status: "VALIDATING", validationLeaseUntil: { lt: now } },
        { status: "FAILED", updatedAt: { lt: staleBefore } },
        {
          status: "READY",
          ownerId: null,
          organizationId: null,
          avatarOf: null,
          logoOf: null,
          updatedAt: { lt: staleBefore }
        },
        {
          status: "READY",
          purpose: "USER_AVATAR",
          avatarOf: null,
          updatedAt: { lt: staleBefore }
        },
        {
          status: "READY",
          purpose: "ORGANIZATION_LOGO",
          logoOf: null,
          updatedAt: { lt: staleBefore }
        }
      ]
    },
    take: 100,
    orderBy: { createdAt: "asc" }
  });
  let deleted = 0;
  let pending = 0;
  for (const candidate of candidates) {
    try {
      const file = await claimFileDeletion(candidate.id);
      await deleteObjectKeys(file);
      await finalizeFileDeletion(file.id);
      deleted += 1;
    } catch {
      pending += 1;
    }
  }
  return { deleted, pending, temporaryObjects };
}

export async function verifyStorageCors() {
  const { client, config } = requireStorage();
  const cors = await client.send(
    new GetBucketCorsCommand({ Bucket: config.bucket })
  );
  const origin = new URL(env.NEXT_PUBLIC_APP_URL).origin;
  const valid = cors.CORSRules?.some((rule) => {
    const origins = rule.AllowedOrigins ?? [];
    const methods = rule.AllowedMethods ?? [];
    const headers = (rule.AllowedHeaders ?? []).map((value) =>
      value.toLowerCase()
    );
    return (
      origins.includes(origin) &&
      methods.includes("PUT") &&
      (headers.includes("*") || headers.includes("content-type"))
    );
  });
  if (!valid) {
    throw new Error(
      `Bucket CORS must allow PUT from ${origin} with content-type.`
    );
  }
  return { origin, valid: true };
}
