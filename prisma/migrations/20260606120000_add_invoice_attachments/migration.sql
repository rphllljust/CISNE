-- Add invoice attachments support

CREATE TABLE IF NOT EXISTS "Attachment" (
  "id" TEXT NOT NULL DEFAULT gen_random_uuid()::text,
  "serviceOrderId" TEXT,
  "invoiceId" TEXT,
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

  CONSTRAINT "Attachment_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Attachment_serviceOrderId_idx" ON "Attachment"("serviceOrderId");
CREATE INDEX IF NOT EXISTS "Attachment_invoiceId_idx" ON "Attachment"("invoiceId");
CREATE INDEX IF NOT EXISTS "Attachment_uploaderId_idx" ON "Attachment"("uploaderId");
CREATE INDEX IF NOT EXISTS "Attachment_category_idx" ON "Attachment"("category");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Attachment_serviceOrderId_fkey'
  ) THEN
    ALTER TABLE "Attachment"
      ADD CONSTRAINT "Attachment_serviceOrderId_fkey"
      FOREIGN KEY ("serviceOrderId") REFERENCES "ServiceOrder"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Attachment_invoiceId_fkey'
  ) THEN
    ALTER TABLE "Attachment"
      ADD CONSTRAINT "Attachment_invoiceId_fkey"
      FOREIGN KEY ("invoiceId") REFERENCES "Invoice"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Attachment_uploaderId_fkey'
  ) THEN
    ALTER TABLE "Attachment"
      ADD CONSTRAINT "Attachment_uploaderId_fkey"
      FOREIGN KEY ("uploaderId") REFERENCES "User"("id")
      ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END $$;
