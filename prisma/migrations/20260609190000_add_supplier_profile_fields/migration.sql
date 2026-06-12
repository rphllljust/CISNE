-- Add supplier profile, address, fiscal and internal responsibility fields
ALTER TABLE "Supplier" ADD COLUMN "personType" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "category" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "supplierType" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "municipalRegistration" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "stateRegistration" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "responsibleInternalId" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "zipCode" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "street" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "number" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "complement" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "district" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "city" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "state" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "country" TEXT DEFAULT 'Brasil';
ALTER TABLE "Supplier" ADD COLUMN "reference" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "taxRegime" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "mainCnae" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "serviceDescription" TEXT;
ALTER TABLE "Supplier" ADD COLUMN "withholdIss" BOOLEAN;
ALTER TABLE "Supplier" ADD COLUMN "withholdInss" BOOLEAN;
ALTER TABLE "Supplier" ADD COLUMN "withholdIrrf" BOOLEAN;
ALTER TABLE "Supplier" ADD COLUMN "withholdPis" BOOLEAN;
ALTER TABLE "Supplier" ADD COLUMN "withholdCofins" BOOLEAN;
ALTER TABLE "Supplier" ADD COLUMN "withholdCsll" BOOLEAN;

ALTER TABLE "Supplier" ADD CONSTRAINT "Supplier_responsibleInternalId_fkey"
  FOREIGN KEY ("responsibleInternalId") REFERENCES "User"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "Supplier_category_idx" ON "Supplier"("category");
CREATE INDEX "Supplier_city_state_idx" ON "Supplier"("city", "state");
CREATE INDEX "Supplier_responsibleInternalId_idx" ON "Supplier"("responsibleInternalId");
