-- Check duplicate (providerId, accountId) pairs before applying this migration.
ALTER TABLE "user"
  ADD COLUMN "role" TEXT DEFAULT 'user',
  ADD COLUMN "banned" BOOLEAN DEFAULT false,
  ADD COLUMN "banReason" TEXT,
  ADD COLUMN "banExpires" TIMESTAMP(3);

ALTER TABLE "session" ADD COLUMN "impersonatedBy" TEXT;

CREATE UNIQUE INDEX "account_providerId_accountId_key"
  ON "account"("providerId", "accountId");
