-- FASE 1: CISNE SERVIÇOS - Modelos Complementares
-- Data: 04 de Junho de 2026

-- ============================================================================
-- NOVOS ENUMS
-- ============================================================================

CREATE TYPE "ClientUnitStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "MeasurementStatus" AS ENUM ('EM_PREPARACAO', 'ENVIADA', 'EM_ANALISE', 'APROVADA', 'APROVADA_PARCIALMENTE', 'REJEITADA', 'FATURADA', 'RECEBIDA');
CREATE TYPE "VehicleStatus" AS ENUM ('DISPONIVEL', 'EM_SERVICO', 'EM_MANUTENCAO', 'BLOQUEADO', 'AGUARDANDO_DOCUMENTO');
CREATE TYPE "DriverStatus" AS ENUM ('DISPONIVEL', 'EM_SERVICO', 'BLOQUEADO', 'DOCUMENTO_VENCIDO', 'INATIVO');
CREATE TYPE "CostType" AS ENUM ('ABASTECIMENTO', 'MANUTENCAO', 'MOTORISTA', 'EQUIPAMENTO', 'OUTRO');

-- ============================================================================
-- TABELA: ClientUnit (Unidades do Cliente)
-- ============================================================================

CREATE TABLE "ClientUnit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "status" "ClientUnitStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClientUnit_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE("clientId", "code")
);

CREATE INDEX "ClientUnit_clientId_idx" ON "ClientUnit"("clientId");
CREATE INDEX "ClientUnit_status_idx" ON "ClientUnit"("status");

-- ============================================================================
-- TABELA: ContractService (Serviços Contratados)
-- ============================================================================

CREATE TABLE "ContractService" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contractId" TEXT NOT NULL,
    "serviceTypeId" TEXT NOT NULL,
    "precoCobrado" DECIMAL(12,2) NOT NULL,
    "unidade" TEXT NOT NULL,
    "quantidade" INTEGER,
    "observacoes" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ContractService_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ContractService_serviceTypeId_fkey" FOREIGN KEY ("serviceTypeId") REFERENCES "ServiceType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE("contractId", "serviceTypeId")
);

CREATE INDEX "ContractService_contractId_idx" ON "ContractService"("contractId");
CREATE INDEX "ContractService_serviceTypeId_idx" ON "ContractService"("serviceTypeId");

-- ============================================================================
-- TABELA: Measurement (Medição Mensal)
-- ============================================================================

CREATE TABLE "Measurement" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "contractId" TEXT NOT NULL,
    "clientUnitId" TEXT,
    "mesPreparo" DATE NOT NULL,
    "mesReferencia" DATE NOT NULL,
    "dataInicio" TIMESTAMP(3) NOT NULL,
    "dataFim" TIMESTAMP(3) NOT NULL,
    "status" "MeasurementStatus" NOT NULL DEFAULT 'EM_PREPARACAO',
    "valorTotal" DECIMAL(12,2) NOT NULL,
    "valorAprovado" DECIMAL(12,2),
    "motivoRejeicao" TEXT,
    "dataEnvio" TIMESTAMP(3),
    "dataAprovacao" TIMESTAMP(3),
    "dataRejeicao" TIMESTAMP(3),
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Measurement_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Measurement_clientUnitId_fkey" FOREIGN KEY ("clientUnitId") REFERENCES "ClientUnit" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "Measurement_contractId_idx" ON "Measurement"("contractId");
CREATE INDEX "Measurement_clientUnitId_idx" ON "Measurement"("clientUnitId");
CREATE INDEX "Measurement_status_idx" ON "Measurement"("status");
CREATE INDEX "Measurement_mesPreparo_idx" ON "Measurement"("mesPreparo");

-- ============================================================================
-- TABELA: MeasurementItem (Items da Medição)
-- ============================================================================

CREATE TABLE "MeasurementItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "measurementId" TEXT NOT NULL,
    "serviceOrderId" TEXT NOT NULL,
    "quantity" DECIMAL(12,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "pricePerUnit" DECIMAL(12,2) NOT NULL,
    "totalPrice" DECIMAL(12,2) NOT NULL,
    "serviceOrderNum" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "MeasurementItem_measurementId_fkey" FOREIGN KEY ("measurementId") REFERENCES "Measurement" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    UNIQUE("measurementId", "serviceOrderId")
);

CREATE INDEX "MeasurementItem_measurementId_idx" ON "MeasurementItem"("measurementId");

-- ============================================================================
-- TABELA: Gloss (Glosas)
-- ============================================================================

CREATE TABLE "Gloss" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "measurementId" TEXT,
    "serviceOrderId" TEXT,
    "valorCobrado" DECIMAL(12,2) NOT NULL,
    "valorAprovado" DECIMAL(12,2) NOT NULL,
    "motivo" TEXT NOT NULL,
    "dataCriacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataAprovacao" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "Gloss_measurementId_idx" ON "Gloss"("measurementId");
CREATE INDEX "Gloss_serviceOrderId_idx" ON "Gloss"("serviceOrderId");
CREATE INDEX "Gloss_status_idx" ON "Gloss"("status");

-- ============================================================================
-- TABELA: Cost (Custos)
-- ============================================================================

CREATE TABLE "Cost" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "serviceOrderId" TEXT,
    "contractId" TEXT,
    "vehicleId" TEXT,
    "driverId" TEXT,
    "tipo" "CostType" NOT NULL,
    "descricao" TEXT NOT NULL,
    "valor" DECIMAL(12,2) NOT NULL,
    "dataCusto" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadadosJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Cost_serviceOrderId_fkey" FOREIGN KEY ("serviceOrderId") REFERENCES "ServiceOrder" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "Cost_serviceOrderId_idx" ON "Cost"("serviceOrderId");
CREATE INDEX "Cost_contractId_idx" ON "Cost"("contractId");
CREATE INDEX "Cost_vehicleId_idx" ON "Cost"("vehicleId");
CREATE INDEX "Cost_driverId_idx" ON "Cost"("driverId");
CREATE INDEX "Cost_tipo_idx" ON "Cost"("tipo");

-- ============================================================================
-- TABELA: Vehicle (Veículos)
-- ============================================================================

CREATE TABLE "Vehicle" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "placa" TEXT NOT NULL UNIQUE,
    "chassi" TEXT,
    "motor" TEXT,
    "cor" TEXT,
    "anoFabricacao" INTEGER,
    "anoModelo" INTEGER,
    "km" DECIMAL(10,2),
    "status" "VehicleStatus" NOT NULL DEFAULT 'DISPONIVEL',
    "ultimaManutencao" TIMESTAMP(3),
    "proximaManutencao" TIMESTAMP(3),
    "seguroVencimentoEm" TIMESTAMP(3),
    "ipvaVencimentoEm" TIMESTAMP(3),
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3)
);

CREATE INDEX "Vehicle_status_idx" ON "Vehicle"("status");
CREATE INDEX "Vehicle_placa_idx" ON "Vehicle"("placa");
CREATE INDEX "Vehicle_deletedAt_idx" ON "Vehicle"("deletedAt");

-- ============================================================================
-- TABELA: Driver (Motoristas)
-- ============================================================================

CREATE TABLE "Driver" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "telefone" TEXT,
    "cpf" TEXT NOT NULL UNIQUE,
    "cnh" TEXT NOT NULL UNIQUE,
    "cnhVencimentoEm" TIMESTAMP(3) NOT NULL,
    "categoriaCnh" TEXT NOT NULL,
    "status" "DriverStatus" NOT NULL DEFAULT 'DISPONIVEL',
    "dataContratacao" TIMESTAMP(3) NOT NULL,
    "endereco" TEXT,
    "observacoes" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletedAt" TIMESTAMP(3)
);

CREATE INDEX "Driver_status_idx" ON "Driver"("status");
CREATE INDEX "Driver_cpf_idx" ON "Driver"("cpf");
CREATE INDEX "Driver_cnhVencimentoEm_idx" ON "Driver"("cnhVencimentoEm");
CREATE INDEX "Driver_deletedAt_idx" ON "Driver"("deletedAt");

-- ============================================================================
-- TABELA: Document (Documentos)
-- ============================================================================

CREATE TABLE "Document" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT,
    "driverId" TEXT,
    "tipoDocumento" TEXT NOT NULL,
    "nomeArquivo" TEXT NOT NULL,
    "caminhoArquivo" TEXT NOT NULL,
    "vencimentoEm" TIMESTAMP(3) NOT NULL,
    "dataCriacao" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataUpload" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" TEXT NOT NULL DEFAULT 'VALIDO',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "Document_vehicleId_idx" ON "Document"("vehicleId");
CREATE INDEX "Document_driverId_idx" ON "Document"("driverId");
CREATE INDEX "Document_vencimentoEm_idx" ON "Document"("vencimentoEm");
CREATE INDEX "Document_status_idx" ON "Document"("status");

-- ============================================================================
-- ALTERAÇÕES AO ServiceOrder
-- ============================================================================

ALTER TABLE "ServiceOrder" ADD COLUMN "validatedAt" TIMESTAMP(3);
ALTER TABLE "ServiceOrder" ADD COLUMN "validatedById" TEXT;
ALTER TABLE "ServiceOrder" ADD COLUMN "actualStartTime" TIMESTAMP(3);
ALTER TABLE "ServiceOrder" ADD COLUMN "actualEndTime" TIMESTAMP(3);
ALTER TABLE "ServiceOrder" ADD COLUMN "costValue" DECIMAL(12,2);
ALTER TABLE "ServiceOrder" ADD COLUMN "rejectedAt" TIMESTAMP(3);
ALTER TABLE "ServiceOrder" ADD COLUMN "rejectedById" TEXT;
ALTER TABLE "ServiceOrder" ADD COLUMN "rejectionReason" TEXT;

ALTER TABLE "ServiceOrder" ADD CONSTRAINT "ServiceOrder_validatedById_fkey" FOREIGN KEY ("validatedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ServiceOrder" ADD CONSTRAINT "ServiceOrder_rejectedById_fkey" FOREIGN KEY ("rejectedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "ServiceOrder_validatedAt_idx" ON "ServiceOrder"("validatedAt");
CREATE INDEX "ServiceOrder_actualStartTime_idx" ON "ServiceOrder"("actualStartTime");

-- ============================================================================
-- ALTERAÇÕES AO Contract
-- ============================================================================

ALTER TABLE "Contract" ADD COLUMN "clientUnitId" TEXT;
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_clientUnitId_fkey" FOREIGN KEY ("clientUnitId") REFERENCES "ClientUnit" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Contract_clientUnitId_idx" ON "Contract"("clientUnitId");

-- ============================================================================
-- ALTERAÇÕES AO Schedule
-- ============================================================================

ALTER TABLE "Schedule" ADD COLUMN "driverId" TEXT;
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Schedule_driverId_idx" ON "Schedule"("driverId");
