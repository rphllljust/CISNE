-- Audit trail expansion

ALTER TABLE "AuditLog"
  ADD COLUMN IF NOT EXISTS "eventId" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  ADD COLUMN IF NOT EXISTS "userName" TEXT,
  ADD COLUMN IF NOT EXISTS "userEmail" TEXT,
  ADD COLUMN IF NOT EXISTS "userRole" TEXT,
  ADD COLUMN IF NOT EXISTS "actionType" TEXT NOT NULL DEFAULT 'UNKNOWN',
  ADD COLUMN IF NOT EXISTS "module" TEXT,
  ADD COLUMN IF NOT EXISTS "resourceId" TEXT,
  ADD COLUMN IF NOT EXISTS "entityName" TEXT,
  ADD COLUMN IF NOT EXISTS "entityId" TEXT,
  ADD COLUMN IF NOT EXISTS "description" TEXT,
  ADD COLUMN IF NOT EXISTS "oldValues" JSONB,
  ADD COLUMN IF NOT EXISTS "newValues" JSONB,
  ADD COLUMN IF NOT EXISTS "changedFields" JSONB,
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'SUCCESS',
  ADD COLUMN IF NOT EXISTS "ipAddress" TEXT,
  ADD COLUMN IF NOT EXISTS "requestMethod" TEXT,
  ADD COLUMN IF NOT EXISTS "requestPath" TEXT,
  ADD COLUMN IF NOT EXISTS "reason" TEXT,
  ADD COLUMN IF NOT EXISTS "errorMessage" TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes WHERE indexname = 'AuditLog_eventId_key'
  ) THEN
    CREATE UNIQUE INDEX "AuditLog_eventId_key" ON "AuditLog"("eventId");
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS "AuditLog_module_entityName_idx" ON "AuditLog"("module", "entityName");
CREATE INDEX IF NOT EXISTS "AuditLog_status_severity_idx" ON "AuditLog"("status", "severity");
CREATE INDEX IF NOT EXISTS "AuditLog_eventId_idx" ON "AuditLog"("eventId");
