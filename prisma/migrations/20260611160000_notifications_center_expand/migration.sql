DO $$
BEGIN
  CREATE TYPE "NotificationReadState" AS ENUM ('UNREAD', 'READ', 'ARCHIVED', 'EXPIRED', 'ACTION_PENDING', 'RESOLVED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE "NotificationSeverity" AS ENUM ('INFO', 'ATTENTION', 'ALERT', 'CRITICAL');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "Notification"
  ADD COLUMN IF NOT EXISTS "category" TEXT,
  ADD COLUMN IF NOT EXISTS "module" TEXT,
  ADD COLUMN IF NOT EXISTS "state" "NotificationReadState" NOT NULL DEFAULT 'UNREAD',
  ADD COLUMN IF NOT EXISTS "priority" "Priority" NOT NULL DEFAULT 'MEDIUM',
  ADD COLUMN IF NOT EXISTS "severity" "NotificationSeverity" NOT NULL DEFAULT 'INFO',
  ADD COLUMN IF NOT EXISTS "recipientRole" TEXT,
  ADD COLUMN IF NOT EXISTS "relatedEntity" TEXT,
  ADD COLUMN IF NOT EXISTS "relatedEntityId" TEXT,
  ADD COLUMN IF NOT EXISTS "actionUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "metadata" JSONB,
  ADD COLUMN IF NOT EXISTS "dedupeKey" TEXT,
  ADD COLUMN IF NOT EXISTS "actionRequired" BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "resolvedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "expiresAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "createdById" TEXT,
  ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

UPDATE "Notification"
SET "state" = CASE WHEN "status" = 'READ' THEN 'READ' ELSE 'UNREAD' END::"NotificationReadState"
WHERE "state" IS NULL;

ALTER TABLE "Notification"
  ADD CONSTRAINT "Notification_createdById_fkey"
  FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Notification"
  ALTER COLUMN "state" SET DEFAULT 'UNREAD',
  ALTER COLUMN "priority" SET DEFAULT 'MEDIUM',
  ALTER COLUMN "severity" SET DEFAULT 'INFO',
  ALTER COLUMN "actionRequired" SET DEFAULT FALSE,
  ALTER COLUMN "updatedAt" SET DEFAULT CURRENT_TIMESTAMP;

CREATE UNIQUE INDEX IF NOT EXISTS "Notification_dedupeKey_key" ON "Notification" ("dedupeKey");
CREATE INDEX IF NOT EXISTS "Notification_userId_state_idx" ON "Notification" ("userId", "state");
CREATE INDEX IF NOT EXISTS "Notification_recipientRole_state_idx" ON "Notification" ("recipientRole", "state");
CREATE INDEX IF NOT EXISTS "Notification_module_type_idx" ON "Notification" ("module", "type");
CREATE INDEX IF NOT EXISTS "Notification_category_state_idx" ON "Notification" ("category", "state");
CREATE INDEX IF NOT EXISTS "Notification_dedupeKey_idx" ON "Notification" ("dedupeKey");

CREATE TABLE IF NOT EXISTS "NotificationPreference" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "module" TEXT NOT NULL,
  "type" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL DEFAULT TRUE,
  "receiveInApp" BOOLEAN NOT NULL DEFAULT TRUE,
  "receiveEmail" BOOLEAN NOT NULL DEFAULT FALSE,
  "receiveCriticalOnly" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NotificationPreference_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "NotificationPreference"
  ADD CONSTRAINT "NotificationPreference_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX IF NOT EXISTS "NotificationPreference_userId_module_type_key" ON "NotificationPreference" ("userId", "module", "type");
CREATE INDEX IF NOT EXISTS "NotificationPreference_userId_idx" ON "NotificationPreference" ("userId");
CREATE INDEX IF NOT EXISTS "NotificationPreference_module_type_idx" ON "NotificationPreference" ("module", "type");

CREATE TABLE IF NOT EXISTS "NotificationEvent" (
  "id" TEXT NOT NULL,
  "notificationId" TEXT NOT NULL,
  "eventType" TEXT NOT NULL,
  "userId" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NotificationEvent_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "NotificationEvent"
  ADD CONSTRAINT "NotificationEvent_notificationId_fkey"
  FOREIGN KEY ("notificationId") REFERENCES "Notification"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "NotificationEvent"
  ADD CONSTRAINT "NotificationEvent_userId_fkey"
  FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "NotificationEvent_notificationId_createdAt_idx" ON "NotificationEvent" ("notificationId", "createdAt");
CREATE INDEX IF NOT EXISTS "NotificationEvent_eventType_idx" ON "NotificationEvent" ("eventType");
CREATE INDEX IF NOT EXISTS "NotificationEvent_userId_idx" ON "NotificationEvent" ("userId");
