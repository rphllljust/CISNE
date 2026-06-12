DO $$
BEGIN
  CREATE TYPE "ProblemActionStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'BLOCKED', 'DONE', 'CANCELED');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

UPDATE "ProblemRecord"
SET "ownerId" = NULL
WHERE "ownerId" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "User"
    WHERE "User"."id" = "ProblemRecord"."ownerId"
  );

UPDATE "ProblemRecord"
SET "openedById" = NULL
WHERE "openedById" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "User"
    WHERE "User"."id" = "ProblemRecord"."openedById"
  );

ALTER TABLE "ProblemRecord"
  ADD CONSTRAINT "ProblemRecord_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ProblemRecord"
  ADD CONSTRAINT "ProblemRecord_openedById_fkey"
  FOREIGN KEY ("openedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE IF NOT EXISTS "ProblemIncident" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "serviceOrderId" TEXT,
  "incidentCode" TEXT,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "source" TEXT DEFAULT 'MANUAL',
  "reportedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProblemIncident_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ProblemIncident"
  ADD CONSTRAINT "ProblemIncident_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "ProblemRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ProblemIncident_problemId_reportedAt_idx" ON "ProblemIncident" ("problemId", "reportedAt");
CREATE INDEX IF NOT EXISTS "ProblemIncident_serviceOrderId_idx" ON "ProblemIncident" ("serviceOrderId");

CREATE TABLE IF NOT EXISTS "ProblemComment" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "authorId" TEXT NOT NULL,
  "visibility" "CommentVisibility" NOT NULL DEFAULT 'INTERNAL',
  "message" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProblemComment_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ProblemComment"
  ADD CONSTRAINT "ProblemComment_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "ProblemRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemComment"
  ADD CONSTRAINT "ProblemComment_authorId_fkey"
  FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ProblemComment_problemId_createdAt_idx" ON "ProblemComment" ("problemId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProblemComment_authorId_idx" ON "ProblemComment" ("authorId");

CREATE TABLE IF NOT EXISTS "ProblemAttachment" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "uploaderId" TEXT NOT NULL,
  "fileName" TEXT NOT NULL,
  "originalFileName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "storageProvider" TEXT NOT NULL DEFAULT 'local',
  "storagePath" TEXT NOT NULL,
  "checksum" TEXT,
  "category" "AttachmentCategory" NOT NULL DEFAULT 'DOCUMENT',
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProblemAttachment_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ProblemAttachment"
  ADD CONSTRAINT "ProblemAttachment_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "ProblemRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemAttachment"
  ADD CONSTRAINT "ProblemAttachment_uploaderId_fkey"
  FOREIGN KEY ("uploaderId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ProblemAttachment_problemId_createdAt_idx" ON "ProblemAttachment" ("problemId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProblemAttachment_uploaderId_idx" ON "ProblemAttachment" ("uploaderId");
CREATE INDEX IF NOT EXISTS "ProblemAttachment_category_idx" ON "ProblemAttachment" ("category");

CREATE TABLE IF NOT EXISTS "ProblemHistory" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "actorId" TEXT,
  "action" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "fromStatus" "ProblemStatus",
  "toStatus" "ProblemStatus",
  "metadata" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProblemHistory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ProblemHistory"
  ADD CONSTRAINT "ProblemHistory_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "ProblemRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemHistory"
  ADD CONSTRAINT "ProblemHistory_actorId_fkey"
  FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ProblemHistory_problemId_createdAt_idx" ON "ProblemHistory" ("problemId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProblemHistory_actorId_idx" ON "ProblemHistory" ("actorId");
CREATE INDEX IF NOT EXISTS "ProblemHistory_action_idx" ON "ProblemHistory" ("action");

CREATE TABLE IF NOT EXISTS "ProblemActionPlan" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "ownerId" TEXT,
  "dueAt" TIMESTAMP(3),
  "status" "ProblemActionStatus" NOT NULL DEFAULT 'OPEN',
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProblemActionPlan_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ProblemActionPlan"
  ADD CONSTRAINT "ProblemActionPlan_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "ProblemRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemActionPlan"
  ADD CONSTRAINT "ProblemActionPlan_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ProblemActionPlan_problemId_createdAt_idx" ON "ProblemActionPlan" ("problemId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProblemActionPlan_ownerId_idx" ON "ProblemActionPlan" ("ownerId");
CREATE INDEX IF NOT EXISTS "ProblemActionPlan_status_idx" ON "ProblemActionPlan" ("status");

CREATE TABLE IF NOT EXISTS "ProblemRisk" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "severity" "Priority" NOT NULL DEFAULT 'MEDIUM',
  "mitigation" TEXT,
  "ownerId" TEXT,
  "status" TEXT NOT NULL DEFAULT 'OPEN',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ProblemRisk_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "ProblemRisk"
  ADD CONSTRAINT "ProblemRisk_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "ProblemRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProblemRisk"
  ADD CONSTRAINT "ProblemRisk_ownerId_fkey"
  FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX IF NOT EXISTS "ProblemRisk_problemId_createdAt_idx" ON "ProblemRisk" ("problemId", "createdAt");
CREATE INDEX IF NOT EXISTS "ProblemRisk_ownerId_idx" ON "ProblemRisk" ("ownerId");
CREATE INDEX IF NOT EXISTS "ProblemRisk_status_idx" ON "ProblemRisk" ("status");
CREATE INDEX IF NOT EXISTS "ProblemRisk_severity_idx" ON "ProblemRisk" ("severity");
