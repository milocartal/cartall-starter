ALTER TYPE "FileStatus" ADD VALUE IF NOT EXISTS 'VALIDATING' BEFORE 'READY';
ALTER TYPE "FileStatus" ADD VALUE IF NOT EXISTS 'DELETING' AFTER 'FAILED';

ALTER TABLE "file"
  ADD COLUMN "temporaryKey" TEXT,
  ADD COLUMN "sourceEtag" TEXT,
  ADD COLUMN "validationToken" TEXT,
  ADD COLUMN "validationLeaseUntil" TIMESTAMP(3),
  ADD COLUMN "deletionRequestedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "file_temporaryKey_key" ON "file"("temporaryKey");
CREATE UNIQUE INDEX "file_validationToken_key" ON "file"("validationToken");
CREATE INDEX "file_status_validationLeaseUntil_idx" ON "file"("status", "validationLeaseUntil");
