CREATE TABLE "CompanySetting" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'primary',
    "legalName" TEXT NOT NULL,
    "tradeName" TEXT,
    "taxId" TEXT NOT NULL,
    "stateRegistration" TEXT,
    "municipalRegistration" TEXT,
    "street" TEXT,
    "number" TEXT,
    "district" TEXT,
    "city" TEXT,
    "state" TEXT,
    "zipCode" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "website" TEXT,
    "legalResponsible" TEXT,
    "logoUrl" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanySetting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CompanySetting_key_key" ON "CompanySetting"("key");
CREATE UNIQUE INDEX "CompanySetting_taxId_key" ON "CompanySetting"("taxId");
CREATE INDEX "CompanySetting_legalName_idx" ON "CompanySetting"("legalName");
CREATE INDEX "CompanySetting_taxId_idx" ON "CompanySetting"("taxId");

CREATE TABLE "PlatformSetting" (
    "id" TEXT NOT NULL,
    "section" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "isSensitive" BOOLEAN NOT NULL DEFAULT false,
    "isCritical" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "PlatformSetting_section_key_key" ON "PlatformSetting"("section", "key");
CREATE INDEX "PlatformSetting_section_idx" ON "PlatformSetting"("section");

CREATE TABLE "ReferenceDataType" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "module" TEXT,
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReferenceDataType_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReferenceDataType_code_key" ON "ReferenceDataType"("code");
CREATE INDEX "ReferenceDataType_module_idx" ON "ReferenceDataType"("module");

CREATE TABLE "ReferenceData" (
    "id" TEXT NOT NULL,
    "typeId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "module" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReferenceData_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ReferenceData_typeId_code_key" ON "ReferenceData"("typeId", "code");
CREATE INDEX "ReferenceData_typeId_isActive_idx" ON "ReferenceData"("typeId", "isActive");
CREATE INDEX "ReferenceData_module_idx" ON "ReferenceData"("module");
CREATE INDEX "ReferenceData_displayOrder_idx" ON "ReferenceData"("displayOrder");

ALTER TABLE "ReferenceData"
ADD CONSTRAINT "ReferenceData_typeId_fkey"
FOREIGN KEY ("typeId") REFERENCES "ReferenceDataType"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "IntegrationSetting" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider" TEXT,
    "environment" TEXT NOT NULL DEFAULT 'HOMOLOGACAO',
    "status" TEXT NOT NULL DEFAULT 'INATIVA',
    "endpointUrl" TEXT,
    "credentials" JSONB,
    "metadata" JSONB,
    "lastTestedAt" TIMESTAMP(3),
    "lastTestStatus" TEXT,
    "lastError" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntegrationSetting_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "IntegrationSetting_code_key" ON "IntegrationSetting"("code");
CREATE INDEX "IntegrationSetting_status_idx" ON "IntegrationSetting"("status");
CREATE INDEX "IntegrationSetting_environment_idx" ON "IntegrationSetting"("environment");
