CREATE TYPE "FileStatus" AS ENUM ('PENDING', 'READY', 'FAILED');
CREATE TYPE "FilePurpose" AS ENUM ('GENERIC', 'USER_AVATAR', 'ORGANIZATION_LOGO');

CREATE TABLE "file" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "detectedMimeType" TEXT,
    "size" BIGINT NOT NULL,
    "checksum" TEXT,
    "status" "FileStatus" NOT NULL DEFAULT 'PENDING',
    "purpose" "FilePurpose" NOT NULL DEFAULT 'GENERIC',
    "private" BOOLEAN NOT NULL DEFAULT true,
    "ownerId" TEXT,
    "organizationId" TEXT,
    "expiresAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "file_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "user" ADD COLUMN "avatarFileId" TEXT;
ALTER TABLE "organization" ADD COLUMN "logoFileId" TEXT;

CREATE UNIQUE INDEX "file_key_key" ON "file"("key");
CREATE INDEX "file_ownerId_createdAt_idx" ON "file"("ownerId", "createdAt");
CREATE INDEX "file_organizationId_createdAt_idx" ON "file"("organizationId", "createdAt");
CREATE INDEX "file_status_expiresAt_idx" ON "file"("status", "expiresAt");
CREATE UNIQUE INDEX "user_avatarFileId_key" ON "user"("avatarFileId");
CREATE UNIQUE INDEX "organization_logoFileId_key" ON "organization"("logoFileId");

ALTER TABLE "file" ADD CONSTRAINT "file_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "file" ADD CONSTRAINT "file_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "user" ADD CONSTRAINT "user_avatarFileId_fkey" FOREIGN KEY ("avatarFileId") REFERENCES "file"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "organization" ADD CONSTRAINT "organization_logoFileId_fkey" FOREIGN KEY ("logoFileId") REFERENCES "file"("id") ON DELETE SET NULL ON UPDATE CASCADE;
