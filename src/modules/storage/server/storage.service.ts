import "server-only";
import { randomUUID } from "node:crypto";
import path from "node:path";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { TRPCError } from "@trpc/server";
import type { FilePurpose } from "@/generated/prisma";
import { db } from "@/server/db";
import { getStorageClient } from "./storage-client";
import { allowedFileTypes, validateFileContent } from "./validation";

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

async function organizationRole(userId: string, organizationId: string) {
  return db.member.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    select: { role: true }
  });
}

export async function canReadStoredFile(
  userId: string,
  file: { ownerId: string | null; organizationId: string | null }
) {
  if (file.organizationId) {
    return Boolean(await organizationRole(userId, file.organizationId));
  }
  return file.ownerId === userId;
}

export async function canManageStoredFile(
  userId: string,
  file: { ownerId: string | null; organizationId: string | null }
) {
  if (file.organizationId) {
    const member = await organizationRole(userId, file.organizationId);
    return Boolean(
      member?.role
        .split(",")
        .some((role) => role === "owner" || role === "admin")
    );
  }
  return file.ownerId === userId;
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
  if (input.size > config.maxFileSize)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Fichier trop volumineux."
    });
  if (!allowedFileTypes(input.purpose).has(input.mimeType))
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Type de fichier non autorisé."
    });
  if (input.purpose === "ORGANIZATION_LOGO" && !input.organizationId)
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: "Une organisation est requise."
    });
  if (input.organizationId) {
    const member = await organizationRole(userId, input.organizationId);
    if (
      !member ||
      (input.purpose === "ORGANIZATION_LOGO" &&
        !member.role
          .split(",")
          .some((role) => role === "owner" || role === "admin"))
    ) {
      throw new TRPCError({ code: "FORBIDDEN" });
    }
  }

  const id = randomUUID();
  const key = `${input.organizationId ? `organizations/${input.organizationId}` : `users/${userId}`}/${new Date().getUTCFullYear()}/${id}-${safeName(input.name)}`;
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const file = await db.file.create({
    data: {
      id,
      key,
      name: input.name,
      mimeType: input.mimeType,
      size: BigInt(input.size),
      purpose: input.purpose,
      ownerId: userId,
      organizationId: input.organizationId,
      expiresAt
    }
  });
  try {
    const uploadUrl = await getSignedUrl(
      client,
      new PutObjectCommand({
        Bucket: config.bucket,
        Key: key,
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
        "content-type": input.mimeType,
        "x-amz-meta-upload-id": id
      }
    };
  } catch (error) {
    await db.file.delete({ where: { id } });
    throw error;
  }
}

export async function completeUpload(userId: string, fileId: string) {
  const { client, config } = requireStorage();
  const file = await db.file.findUnique({ where: { id: fileId } });
  if (
    !file ||
    file.ownerId !== userId ||
    !(await canReadStoredFile(userId, file))
  )
    throw new TRPCError({ code: "NOT_FOUND" });
  if (file.status === "READY") return file;
  if (
    file.status !== "PENDING" ||
    !file.expiresAt ||
    file.expiresAt < new Date()
  )
    throw new TRPCError({ code: "BAD_REQUEST", message: "Upload expiré." });

  try {
    const object = await client.send(
      new GetObjectCommand({ Bucket: config.bucket, Key: file.key })
    );
    const bytes = await object.Body?.transformToByteArray();
    if (
      !bytes ||
      bytes.byteLength !== Number(file.size) ||
      bytes.byteLength > config.maxFileSize
    )
      throw new Error("Invalid object size");
    const validation = await validateFileContent({
      bytes,
      purpose: file.purpose,
      declaredMimeType: file.mimeType,
      declaredSize: Number(file.size),
      maxFileSize: config.maxFileSize
    });
    return await db.file.update({
      where: { id: file.id },
      data: {
        status: "READY",
        detectedMimeType: validation.detectedMimeType,
        checksum: validation.checksum,
        completedAt: new Date(),
        expiresAt: null
      }
    });
  } catch (error) {
    await client
      .send(new DeleteObjectCommand({ Bucket: config.bucket, Key: file.key }))
      .catch(() => undefined);
    await db.file.update({
      where: { id: file.id },
      data: { status: "FAILED" }
    });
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
  if (!file || file.status !== "READY")
    throw new TRPCError({ code: "NOT_FOUND" });
  if (!(await canReadStoredFile(userId, file)))
    throw new TRPCError({ code: "FORBIDDEN" });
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

export async function setUserAvatar(userId: string, fileId: string) {
  const file = await db.file.findFirst({
    where: {
      id: fileId,
      ownerId: userId,
      purpose: "USER_AVATAR",
      status: "READY",
      detectedMimeType: { startsWith: "image/" }
    }
  });
  if (!file)
    throw new TRPCError({ code: "BAD_REQUEST", message: "Avatar invalide." });
  await db.user.update({
    where: { id: userId },
    data: { avatarFileId: file.id, image: `/api/files/${file.id}` }
  });
  return { image: `/api/files/${file.id}` };
}

export async function setOrganizationLogo(
  userId: string,
  organizationId: string,
  fileId: string
) {
  const member = await organizationRole(userId, organizationId);
  if (
    !member?.role
      .split(",")
      .some((role) => role === "owner" || role === "admin")
  )
    throw new TRPCError({ code: "FORBIDDEN" });
  const file = await db.file.findFirst({
    where: {
      id: fileId,
      organizationId,
      purpose: "ORGANIZATION_LOGO",
      status: "READY",
      detectedMimeType: { startsWith: "image/" }
    }
  });
  if (!file)
    throw new TRPCError({ code: "BAD_REQUEST", message: "Logo invalide." });
  await db.organization.update({
    where: { id: organizationId },
    data: { logoFileId: file.id, logo: `/api/files/${file.id}` }
  });
  return { logo: `/api/files/${file.id}` };
}

export async function deleteFile(userId: string, fileId: string) {
  const { client, config } = requireStorage();
  const file = await db.file.findUnique({ where: { id: fileId } });
  if (!file) throw new TRPCError({ code: "NOT_FOUND" });
  if (!(await canManageStoredFile(userId, file)))
    throw new TRPCError({ code: "FORBIDDEN" });
  await client.send(
    new DeleteObjectCommand({ Bucket: config.bucket, Key: file.key })
  );
  await db.$transaction([
    db.user.updateMany({
      where: { avatarFileId: file.id },
      data: { avatarFileId: null, image: null }
    }),
    db.organization.updateMany({
      where: { logoFileId: file.id },
      data: { logoFileId: null, logo: null }
    }),
    db.file.delete({ where: { id: file.id } })
  ]);
  return { success: true };
}

export async function cleanupStorage(now = new Date()) {
  const { client, config } = requireStorage();
  const stale = await db.file.findMany({
    where: {
      OR: [
        { status: "PENDING", expiresAt: { lt: now } },
        {
          status: "FAILED",
          updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        },
        {
          status: "READY",
          ownerId: null,
          organizationId: null,
          avatarOf: null,
          logoOf: null,
          updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        },
        {
          status: "READY",
          purpose: "USER_AVATAR",
          avatarOf: null,
          updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        },
        {
          status: "READY",
          purpose: "ORGANIZATION_LOGO",
          logoOf: null,
          updatedAt: { lt: new Date(now.getTime() - 24 * 60 * 60 * 1000) }
        }
      ]
    },
    take: 100,
    orderBy: { createdAt: "asc" }
  });
  for (const file of stale) {
    await client
      .send(new DeleteObjectCommand({ Bucket: config.bucket, Key: file.key }))
      .catch(() => undefined);
    await db.file.deleteMany({ where: { id: file.id } });
  }
  return { count: stale.length };
}
