-- CreateEnum
CREATE TYPE "SupplierStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'BLOCKED', 'UNDER_REVIEW', 'PENDING_DOCUMENTS', 'CONTRACT_EXPIRED', 'HOMOLOGATED', 'NOT_HOMOLOGATED');

-- CreateEnum
CREATE TYPE "SupplierBankAccountType" AS ENUM ('CHECKING', 'SAVINGS', 'PAYMENT', 'DIGITAL', 'OTHER');

-- CreateEnum
CREATE TYPE "SupplierDocumentType" AS ENUM ('SOCIAL_CONTRACT', 'CNPJ_CARD', 'NEGATIVE_CERTIFICATE', 'BANK_PROOF', 'ID_DOCUMENT', 'ADDRESS_PROOF', 'COMMERCIAL_PROPOSAL', 'CONTRACT', 'INVOICE', 'LICENSE', 'OTHER');

-- CreateEnum
CREATE TYPE "SupplierDocumentStatus" AS ENUM ('PENDING', 'VALID', 'EXPIRED', 'REJECTED');

-- CreateEnum
CREATE TYPE "SupplierOperationalLinkType" AS ENUM ('SERVICE_ORDER', 'ASSET', 'MAINTENANCE', 'INVOICE', 'PAYABLE_ACCOUNT', 'CONTRACT', 'PURCHASE', 'COST_CENTER', 'PROJECT', 'INTERNAL_RESPONSIBLE');

-- CreateEnum
CREATE TYPE "SupplierHistoryActionType" AS ENUM ('CREATED', 'UPDATED', 'STATUS_CHANGED', 'CONTRACT_ADDED', 'CONTRACT_UPDATED', 'CONTRACT_EXPIRED', 'DOCUMENT_ADDED', 'DOCUMENT_UPDATED', 'CONTACT_ADDED', 'CONTACT_UPDATED', 'BANK_DATA_UPDATED', 'LINK_CREATED', 'LINK_REMOVED', 'BLOCKED', 'INACTIVATED', 'DELETED');

-- AlterTable
ALTER TABLE "Supplier" ADD COLUMN     "status" "SupplierStatus" NOT NULL DEFAULT 'ACTIVE';

-- CreateTable
CREATE TABLE "SupplierContact" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT,
    "department" TEXT,
    "phone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierBankAccount" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "bankCode" TEXT,
    "bankName" TEXT NOT NULL,
    "branch" TEXT,
    "accountNumber" TEXT NOT NULL,
    "accountDigit" TEXT,
    "accountType" "SupplierBankAccountType" NOT NULL DEFAULT 'CHECKING',
    "pixKey" TEXT,
    "holderName" TEXT NOT NULL,
    "holderTaxId" TEXT,
    "notes" TEXT,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierBankAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierDocument" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "attachmentId" TEXT,
    "documentType" "SupplierDocumentType" NOT NULL,
    "status" "SupplierDocumentStatus" NOT NULL DEFAULT 'PENDING',
    "documentNumber" TEXT,
    "issuedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "uploadedById" TEXT,
    "verifiedById" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierHistory" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "actionType" "SupplierHistoryActionType" NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "before" JSONB,
    "after" JSONB,
    "metadata" JSONB,
    "actorId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SupplierHistory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SupplierOperationalLink" (
    "id" TEXT NOT NULL,
    "supplierId" TEXT NOT NULL,
    "linkType" "SupplierOperationalLinkType" NOT NULL,
    "referenceId" TEXT,
    "referenceCode" TEXT,
    "referenceName" TEXT,
    "notes" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SupplierOperationalLink_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Supplier_status_idx" ON "Supplier"("status");

-- CreateIndex
CREATE INDEX "SupplierContact_supplierId_idx" ON "SupplierContact"("supplierId");

-- CreateIndex
CREATE INDEX "SupplierContact_isPrimary_idx" ON "SupplierContact"("isPrimary");

-- CreateIndex
CREATE INDEX "SupplierContact_active_idx" ON "SupplierContact"("active");

-- CreateIndex
CREATE INDEX "SupplierBankAccount_supplierId_idx" ON "SupplierBankAccount"("supplierId");

-- CreateIndex
CREATE INDEX "SupplierBankAccount_isPrimary_idx" ON "SupplierBankAccount"("isPrimary");

-- CreateIndex
CREATE INDEX "SupplierBankAccount_active_idx" ON "SupplierBankAccount"("active");

-- CreateIndex
CREATE UNIQUE INDEX "SupplierDocument_attachmentId_key" ON "SupplierDocument"("attachmentId");

-- CreateIndex
CREATE INDEX "SupplierDocument_supplierId_idx" ON "SupplierDocument"("supplierId");

-- CreateIndex
CREATE INDEX "SupplierDocument_documentType_idx" ON "SupplierDocument"("documentType");

-- CreateIndex
CREATE INDEX "SupplierDocument_status_idx" ON "SupplierDocument"("status");

-- CreateIndex
CREATE INDEX "SupplierDocument_expiresAt_idx" ON "SupplierDocument"("expiresAt");

-- CreateIndex
CREATE INDEX "SupplierHistory_supplierId_createdAt_idx" ON "SupplierHistory"("supplierId", "createdAt");

-- CreateIndex
CREATE INDEX "SupplierHistory_actionType_idx" ON "SupplierHistory"("actionType");

-- CreateIndex
CREATE INDEX "SupplierOperationalLink_supplierId_idx" ON "SupplierOperationalLink"("supplierId");

-- CreateIndex
CREATE INDEX "SupplierOperationalLink_linkType_idx" ON "SupplierOperationalLink"("linkType");

-- CreateIndex
CREATE INDEX "SupplierOperationalLink_active_idx" ON "SupplierOperationalLink"("active");

-- AddForeignKey
ALTER TABLE "SupplierContact" ADD CONSTRAINT "SupplierContact_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierBankAccount" ADD CONSTRAINT "SupplierBankAccount_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierDocument" ADD CONSTRAINT "SupplierDocument_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierDocument" ADD CONSTRAINT "SupplierDocument_attachmentId_fkey" FOREIGN KEY ("attachmentId") REFERENCES "Attachment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierHistory" ADD CONSTRAINT "SupplierHistory_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierOperationalLink" ADD CONSTRAINT "SupplierOperationalLink_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE CASCADE ON UPDATE CASCADE;
