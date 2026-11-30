ALTER TABLE "audit_log" ADD COLUMN "requestId" TEXT;

CREATE UNIQUE INDEX "audit_log_requestId_key" ON "audit_log"("requestId");

CREATE OR REPLACE FUNCTION protect_audit_log_rows()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF current_setting('app.audit_retention', true) = 'on' THEN
      RETURN OLD;
    END IF;
    RAISE EXCEPTION 'audit_log rows are append-only';
  END IF;

  IF NEW IS NOT DISTINCT FROM OLD THEN
    RETURN NEW;
  END IF;

  -- Preserve audit history when the actor account is deleted and its foreign
  -- key is anonymized through ON DELETE SET NULL.
  IF OLD."actorId" IS NOT NULL
    AND NEW."actorId" IS NULL
    AND ROW(
      NEW."id", NEW."action", NEW."resourceType", NEW."resourceId",
      NEW."organizationId", NEW."metadata", NEW."createdAt", NEW."requestId"
    ) IS NOT DISTINCT FROM ROW(
      OLD."id", OLD."action", OLD."resourceType", OLD."resourceId",
      OLD."organizationId", OLD."metadata", OLD."createdAt", OLD."requestId"
    )
  THEN
    RETURN NEW;
  END IF;

  RAISE EXCEPTION 'audit_log rows are append-only';
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER audit_log_append_only
BEFORE UPDATE OR DELETE ON "audit_log"
FOR EACH ROW EXECUTE FUNCTION protect_audit_log_rows();
