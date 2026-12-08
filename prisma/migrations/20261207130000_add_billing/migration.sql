ALTER TABLE "user" ADD COLUMN "stripeCustomerId" TEXT;
ALTER TABLE "organization" ADD COLUMN "stripeCustomerId" TEXT;

CREATE UNIQUE INDEX "user_stripeCustomerId_key" ON "user"("stripeCustomerId");
CREATE UNIQUE INDEX "organization_stripeCustomerId_key" ON "organization"("stripeCustomerId");

CREATE TABLE "subscription" (
  "id" TEXT NOT NULL,
  "plan" TEXT NOT NULL,
  "referenceId" TEXT NOT NULL,
  "stripeCustomerId" TEXT,
  "stripeSubscriptionId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'incomplete',
  "periodStart" TIMESTAMP(3),
  "periodEnd" TIMESTAMP(3),
  "trialStart" TIMESTAMP(3),
  "trialEnd" TIMESTAMP(3),
  "cancelAtPeriodEnd" BOOLEAN DEFAULT false,
  "cancelAt" TIMESTAMP(3),
  "canceledAt" TIMESTAMP(3),
  "endedAt" TIMESTAMP(3),
  "seats" INTEGER,
  "billingInterval" TEXT,
  "stripeScheduleId" TEXT,
  CONSTRAINT "subscription_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "subscription_stripeSubscriptionId_key" ON "subscription"("stripeSubscriptionId");
CREATE INDEX "subscription_referenceId_status_idx" ON "subscription"("referenceId", "status");
CREATE INDEX "subscription_stripeCustomerId_idx" ON "subscription"("stripeCustomerId");

CREATE TABLE "manual_entitlement" (
  "id" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "value" JSONB NOT NULL,
  "reason" TEXT,
  "expiresAt" TIMESTAMP(3),
  "revokedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  "userId" TEXT,
  "organizationId" TEXT,
  "grantedById" TEXT,
  CONSTRAINT "manual_entitlement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "manual_entitlement_exactly_one_subject" CHECK (num_nonnulls("userId", "organizationId") = 1),
  CONSTRAINT "manual_entitlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "manual_entitlement_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "manual_entitlement_grantedById_fkey" FOREIGN KEY ("grantedById") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "manual_entitlement_userId_key_expiresAt_idx" ON "manual_entitlement"("userId", "key", "expiresAt");
CREATE INDEX "manual_entitlement_organizationId_key_expiresAt_idx" ON "manual_entitlement"("organizationId", "key", "expiresAt");
CREATE INDEX "manual_entitlement_revokedAt_expiresAt_idx" ON "manual_entitlement"("revokedAt", "expiresAt");

CREATE TABLE "billing_webhook_event" (
  "id" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "processedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "billing_webhook_event_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "billing_webhook_event_processedAt_idx" ON "billing_webhook_event"("processedAt");
