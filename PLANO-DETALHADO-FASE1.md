# 📋 PLANO DETALHADO - FASE 1: COMPLEMENTAÇÃO ESSENCIAL

**Duração:** 2 semanas (10 dias úteis)  
**Dev:** 1 senior full-time  
**Objetivo:** Tornar o fluxo Cisne funcional sem quebrar nada existente

---

## 📅 SEMANA 1 - BANCO DE DADOS + VALIDAÇÕES

### DIA 1-2 (Segunda-Terça): MODELOS PRISMA

#### Arquivo: `prisma/schema.prisma`

**1. Adicionar Enums novos:**
```prisma
enum ClientUnitStatus {
  ACTIVE
  INACTIVE
}

enum MeasurementStatus {
  EM_PREPARACAO
  ENVIADA
  EM_ANALISE
  APROVADA
  APROVADA_PARCIALMENTE
  REJEITADA
  FATURADA
  RECEBIDA
}

enum VehicleStatus {
  DISPONIVEL
  EM_SERVICO
  EM_MANUTENCAO
  BLOQUEADO
  AGUARDANDO_DOCUMENTO
}

enum DriverStatus {
  DISPONIVEL
  EM_SERVICO
  BLOQUEADO
  DOCUMENTO_VENCIDO
  INATIVO
}

enum CostType {
  ABASTECIMENTO
  MANUTENCAO
  MOTORISTA
  EQUIPAMENTO
  OUTRO
}
```

**2. Adicionar novos Models:**

```prisma
// Unidades do Cliente (ex: unidades AMAGGI)
model ClientUnit {
  id            String   @id @default(uuid())
  clientId      String
  code          String
  name          String
  city          String
  state         String
  client        Client   @relation(fields: [clientId], references: [id])
  contracts     Contract[] @relation("ClientUnitContract")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@unique([clientId, code])
  @@index([clientId])
}

// Serviços Contratados (qual serviço, preço, quantidade)
model ContractService {
  id              String   @id @default(uuid())
  contractId      String
  serviceTypeId   String
  precoCobrado    Decimal  @db.Decimal(12, 2)
  unidade         String   // HORA, VIAGEM, FIXO, QUANTIDADE
  quantidade      Int?     // ex: 40 horas/mês
  observacoes     String?
  ativo           Boolean  @default(true)
  contract        Contract @relation(fields: [contractId], references: [id])
  serviceType     ServiceType @relation(fields: [serviceTypeId], references: [id])
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@unique([contractId, serviceTypeId])
  @@index([contractId])
  @@index([serviceTypeId])
}

// Medição Mensal
model Measurement {
  id                    String          @id @default(uuid())
  contractId            String
  clientUnitId          String?
  mesPreparo            DateTime        @db.Date
  mesReferencia         DateTime        @db.Date
  dataInicio            DateTime
  dataFim               DateTime
  status                MeasurementStatus @default(EM_PREPARACAO)
  valorTotal            Decimal         @db.Decimal(12, 2)
  valorAprovado         Decimal?        @db.Decimal(12, 2)
  motivoRejeicao        String?
  dataEnvio             DateTime?
  dataAprovacao         DateTime?
  dataRejeicao          DateTime?
  observacoes           String?
  contract              Contract        @relation(fields: [contractId], references: [id])
  items                 MeasurementItem[]
  createdAt             DateTime        @default(now())
  updatedAt             DateTime        @updatedAt

  @@index([contractId])
  @@index([status])
  @@index([mesPreparo])
}

// Items da Medição (OS incluídas)
model MeasurementItem {
  id              String   @id @default(uuid())
  measurementId   String
  serviceOrderId  String
  quantity        Decimal  @db.Decimal(12, 2)
  unit            String   // HORA, VIAGEM, FIXO
  pricePerUnit    Decimal  @db.Decimal(12, 2)
  totalPrice      Decimal  @db.Decimal(12, 2)
  serviceOrderNum Int
  measurement     Measurement @relation(fields: [measurementId], references: [id], onDelete: Cascade)
  createdAt       DateTime @default(now())

  @@unique([measurementId, serviceOrderId])
  @@index([measurementId])
}

// Glosas (rejeição parcial)
model Gloss {
  id              String   @id @default(uuid())
  measurementId   String?
  serviceOrderId  String?
  valorCobrado    Decimal  @db.Decimal(12, 2)
  valorAprovado   Decimal  @db.Decimal(12, 2)
  motivo          String   @db.Text
  dataCriacao     DateTime @default(now())
  dataAprovacao   DateTime?
  status          String   @default("PENDENTE") // PENDENTE, APROVADA, REJEITADA
  createdAt       DateTime @default(now())

  @@index([measurementId])
  @@index([serviceOrderId])
  @@index([status])
}

// Custos (abastecimento, manutenção, etc)
model Cost {
  id              String   @id @default(uuid())
  serviceOrderId  String?
  contractId      String?
  vehicleId       String?
  driverId        String?
  tipo            CostType
  descricao       String
  valor           Decimal  @db.Decimal(12, 2)
  dataCusto       DateTime @default(now())
  metadadosJson   Json?
  createdAt       DateTime @default(now())

  @@index([serviceOrderId])
  @@index([contractId])
  @@index([vehicleId])
  @@index([driverId])
  @@index([tipo])
}

// Veículos (separado de Asset)
model Vehicle {
  id                    String      @id @default(uuid())
  placa                 String      @unique
  chassi                String?
  motor                 String?
  cor                   String?
  anoFabricacao         Int?
  anoModelo             Int?
  km                    Decimal?    @db.Decimal(10, 2)
  status                VehicleStatus @default(DISPONIVEL)
  ultimaManutencao      DateTime?
  proximaManutencao     DateTime?
  seguroVencimentoEm    DateTime?
  ipvaVencimentoEm      DateTime?
  ativo                 Boolean     @default(true)
  createdAt             DateTime    @default(now())
  updatedAt             DateTime    @updatedAt
  deletedAt             DateTime?

  @@index([status])
  @@index([placa])
}

// Motoristas
model Driver {
  id                String    @id @default(uuid())
  nome              String
  email             String?
  telefone          String?
  cpf               String    @unique
  cnh               String    @unique
  cnhVencimentoEm   DateTime
  categoriaCnh      String    // A, B, C, D, etc
  status            DriverStatus @default(DISPONIVEL)
  dataContratacao   DateTime
  endereco          String?
  observacoes       String?
  ativo             Boolean   @default(true)
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt

  @@index([status])
  @@index([cpf])
  @@index([cnhVencimentoEm])
}

// Documentos (vencimentos)
model Document {
  id                String    @id @default(uuid())
  vehicleId         String?
  driverId          String?
  tipoDocumento     String    // SEGURO, IPVA, LICENCIAMENTO, REVISAO, CNH
  nomeArquivo       String
  caminhoArquivo    String
  vencimentoEm      DateTime
  dataCriacao       DateTime  @default(now())
  dataUpload        DateTime  @default(now())
  status            String    @default("VALIDO") // VALIDO, PROX_VENCER, VENCIDO
  createdAt         DateTime  @default(now())

  @@index([vehicleId])
  @@index([driverId])
  @@index([vencimentoEm])
  @@index([status])
}
```

**3. Modificar Models Existentes:**

```prisma
// Adicionar a ServiceOrder
model ServiceOrder {
  // ... campos existentes ...
  
  // Novos campos (optional para compatibilidade)
  validatedAt       DateTime?
  validatedById     String?
  actualStartTime   DateTime?
  actualEndTime     DateTime?
  costValue         Decimal?          @db.Decimal(12, 2)
  rejectedAt        DateTime?
  rejectedById      String?
  rejectionReason   String?
  
  // Relacionamentos novos
  validatedBy       User?             @relation("ServiceOrderValidatedBy", fields: [validatedById], references: [id])
  rejectedBy        User?             @relation("ServiceOrderRejectedBy", fields: [rejectedById], references: [id])
  costs             Cost[]
  
  @@index([validatedAt])
  @@index([actualStartTime])
}

// Adicionar a Contract
model Contract {
  // ... campos existentes ...
  
  clientUnitId      String?           // Para vincular a unidade AMAGGI
  clientUnit        ClientUnit?       @relation("ClientUnitContract", fields: [clientUnitId], references: [id])
  services          ContractService[]
  measurements      Measurement[]
  
  @@index([clientUnitId])
}

// Adicionar a Client
model Client {
  // ... campos existentes ...
  
  units             ClientUnit[]
}

// Adicionar a Schedule
model Schedule {
  // ... campos existentes ...
  
  driverId          String?           // Novo, opcional (manter technicianId para compatibilidade)
  driver            Driver?           @relation(fields: [driverId], references: [id])
  
  @@index([driverId])
}

// Adicionar a ServiceType
model ServiceType {
  // ... campos existentes ...
  
  contractServices  ContractService[]
}

// Adicionar a User (para relacionamentos)
model User {
  // ... campos existentes ...
  
  validatedServiceOrders   ServiceOrder[] @relation("ServiceOrderValidatedBy")
  rejectedServiceOrders    ServiceOrder[] @relation("ServiceOrderRejectedBy")
}
```

**Checklist Dia 1-2:**
- [ ] Editar `prisma/schema.prisma` com novos models
- [ ] Executar `npx prisma format` (formatar)
- [ ] Executar `npx prisma validate` (validar schema)
- [ ] Se houver erros, corrigir
- [ ] Commit: "feat(db): add Cisne operational models (ClientUnit, ContractService, Measurement, etc)"

---

### DIA 3 (Quarta): MIGRATIONS

#### Arquivo: `prisma/migrations/[timestamp]_add_cisne_models/migration.sql`

```sql
-- 1. Novos Enums
CREATE TYPE "ClientUnitStatus" AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE "MeasurementStatus" AS ENUM ('EM_PREPARACAO', 'ENVIADA', 'EM_ANALISE', 'APROVADA', 'APROVADA_PARCIALMENTE', 'REJEITADA', 'FATURADA', 'RECEBIDA');
CREATE TYPE "VehicleStatus" AS ENUM ('DISPONIVEL', 'EM_SERVICO', 'EM_MANUTENCAO', 'BLOQUEADO', 'AGUARDANDO_DOCUMENTO');
CREATE TYPE "DriverStatus" AS ENUM ('DISPONIVEL', 'EM_SERVICO', 'BLOQUEADO', 'DOCUMENTO_VENCIDO', 'INATIVO');
CREATE TYPE "CostType" AS ENUM ('ABASTECIMENTO', 'MANUTENCAO', 'MOTORISTA', 'EQUIPAMENTO', 'OUTRO');

-- 2. Nova Tabela: ClientUnit
CREATE TABLE "ClientUnit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clientId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ClientUnit_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE("clientId", "code")
);

-- 3. Nova Tabela: ContractService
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
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ContractService_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ContractService_serviceTypeId_fkey" FOREIGN KEY ("serviceTypeId") REFERENCES "ServiceType" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    UNIQUE("contractId", "serviceTypeId")
);

-- 4. Nova Tabela: Measurement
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
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Measurement_contractId_fkey" FOREIGN KEY ("contractId") REFERENCES "Contract" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Measurement_clientUnitId_fkey" FOREIGN KEY ("clientUnitId") REFERENCES "ClientUnit" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- 5. Nova Tabela: MeasurementItem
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

-- 6. Nova Tabela: Gloss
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

-- 7. Nova Tabela: Cost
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
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Nova Tabela: Vehicle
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
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3)
);

-- 9. Nova Tabela: Driver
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
    "updatedAt" TIMESTAMP(3) NOT NULL
);

-- 10. Nova Tabela: Document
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

-- 11. Alter ServiceOrder (adicionar campos opcionais)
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

-- 12. Alter Contract
ALTER TABLE "Contract" ADD COLUMN "clientUnitId" TEXT;
ALTER TABLE "Contract" ADD CONSTRAINT "Contract_clientUnitId_fkey" FOREIGN KEY ("clientUnitId") REFERENCES "ClientUnit" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 13. Alter Schedule
ALTER TABLE "Schedule" ADD COLUMN "driverId" TEXT;
ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "Driver" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 14. Create Indexes
CREATE INDEX "ClientUnit_clientId_idx" ON "ClientUnit"("clientId");
CREATE INDEX "ContractService_contractId_idx" ON "ContractService"("contractId");
CREATE INDEX "ContractService_serviceTypeId_idx" ON "ContractService"("serviceTypeId");
CREATE INDEX "Measurement_contractId_idx" ON "Measurement"("contractId");
CREATE INDEX "Measurement_status_idx" ON "Measurement"("status");
CREATE INDEX "Measurement_mesPreparo_idx" ON "Measurement"("mesPreparo");
CREATE INDEX "MeasurementItem_measurementId_idx" ON "MeasurementItem"("measurementId");
CREATE INDEX "Gloss_measurementId_idx" ON "Gloss"("measurementId");
CREATE INDEX "Gloss_serviceOrderId_idx" ON "Gloss"("serviceOrderId");
CREATE INDEX "Gloss_status_idx" ON "Gloss"("status");
CREATE INDEX "Cost_serviceOrderId_idx" ON "Cost"("serviceOrderId");
CREATE INDEX "Cost_contractId_idx" ON "Cost"("contractId");
CREATE INDEX "Cost_vehicleId_idx" ON "Cost"("vehicleId");
CREATE INDEX "Cost_driverId_idx" ON "Cost"("driverId");
CREATE INDEX "Cost_tipo_idx" ON "Cost"("tipo");
CREATE INDEX "Vehicle_status_idx" ON "Vehicle"("status");
CREATE INDEX "Vehicle_placa_idx" ON "Vehicle"("placa");
CREATE INDEX "Driver_status_idx" ON "Driver"("status");
CREATE INDEX "Driver_cpf_idx" ON "Driver"("cpf");
CREATE INDEX "Driver_cnhVencimentoEm_idx" ON "Driver"("cnhVencimentoEm");
CREATE INDEX "Document_vehicleId_idx" ON "Document"("vehicleId");
CREATE INDEX "Document_driverId_idx" ON "Document"("driverId");
CREATE INDEX "Document_vencimentoEm_idx" ON "Document"("vencimentoEm");
CREATE INDEX "Document_status_idx" ON "Document"("status");
CREATE INDEX "ServiceOrder_validatedAt_idx" ON "ServiceOrder"("validatedAt");
CREATE INDEX "ServiceOrder_actualStartTime_idx" ON "ServiceOrder"("actualStartTime");
CREATE INDEX "Contract_clientUnitId_idx" ON "Contract"("clientUnitId");
CREATE INDEX "Schedule_driverId_idx" ON "Schedule"("driverId");
```

**Checklist Dia 3:**
- [ ] Executar `npx prisma migrate dev --name add_cisne_models`
- [ ] Validar que migration passou
- [ ] Testar em dev se banco responde
- [ ] Commit: "feat(migrations): add Cisne operational tables and columns"

---

### DIA 4 (Quinta): VALIDAÇÕES DE NEGÓCIO

#### Arquivo: `src/common/guards/business-rules.guard.ts`

```typescript
import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '@/infrastructure/prisma/prisma.service';

@Injectable()
export class BusinessRulesService {
  constructor(private prisma: PrismaService) {}

  async validateContractActive(contractId: string): Promise<void> {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      select: { status: true },
    });

    if (!contract) {
      throw new BadRequestException('Contrato não encontrado');
    }

    if (contract.status !== 'ACTIVE') {
      throw new BadRequestException(
        `Contrato não está ativo. Status atual: ${contract.status}`
      );
    }
  }

  async validateVehicleAvailable(vehicleId: string): Promise<void> {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId },
      select: { status: true },
    });

    if (!vehicle) {
      throw new BadRequestException('Veículo não encontrado');
    }

    if (vehicle.status === 'EM_MANUTENCAO') {
      throw new BadRequestException('Veículo está em manutenção');
    }

    if (vehicle.status === 'BLOQUEADO') {
      throw new BadRequestException('Veículo está bloqueado');
    }

    if (vehicle.status === 'AGUARDANDO_DOCUMENTO') {
      throw new BadRequestException('Veículo está aguardando documentação');
    }
  }

  async validateDriverAvailable(driverId: string): Promise<void> {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      select: { status: true, cnhVencimentoEm: true },
    });

    if (!driver) {
      throw new BadRequestException('Motorista não encontrado');
    }

    if (driver.status === 'BLOQUEADO') {
      throw new BadRequestException('Motorista está bloqueado');
    }

    if (driver.status === 'DOCUMENTO_VENCIDO') {
      throw new BadRequestException('Motorista possui documento vencido');
    }

    if (driver.status === 'INATIVO') {
      throw new BadRequestException('Motorista está inativo');
    }

    if (driver.cnhVencimentoEm < new Date()) {
      throw new BadRequestException('CNH do motorista está vencida');
    }
  }

  async validateNoScheduleConflict(
    vehicleId: string | undefined,
    driverId: string | undefined,
    startTime: Date,
    endTime: Date,
    excludeScheduleId?: string
  ): Promise<void> {
    if (!vehicleId && !driverId) {
      return; // Sem restrições
    }

    const where: any = {
      AND: [
        { serviceOrder: { status: { not: 'CANCELED' } } },
        {
          OR: [
            {
              AND: [
                { scheduledStart: { lt: endTime } },
                { scheduledEnd: { gt: startTime } },
              ],
            },
          ],
        },
      ],
    };

    if (excludeScheduleId) {
      where.id = { not: excludeScheduleId };
    }

    if (vehicleId) {
      where.OR = [
        ...(where.OR || []),
        {
          AND: [
            { vehicleId },
            { scheduledStart: { lt: endTime } },
            { scheduledEnd: { gt: startTime } },
          ],
        },
      ];
    }

    if (driverId) {
      where.OR = [
        ...(where.OR || []),
        {
          AND: [
            { driverId },
            { scheduledStart: { lt: endTime } },
            { scheduledEnd: { gt: startTime } },
          ],
        },
      ];
    }

    const conflict = await this.prisma.schedule.findFirst({ where });

    if (conflict) {
      throw new BadRequestException(
        'Conflito de agendamento: veículo ou motorista já agendado para este período'
      );
    }
  }

  async validateServiceOrderCanBeFulfilled(serviceOrderId: string): Promise<void> {
    const so = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      select: { status: true },
    });

    if (!so) {
      throw new BadRequestException('Ordem de serviço não encontrada');
    }

    if (so.status !== 'COMPLETED') {
      throw new BadRequestException(
        `Ordem de serviço deve estar COMPLETED. Status atual: ${so.status}`
      );
    }
  }

  async validateMeasurementApprovedValue(
    totalValue: number,
    approvedValue: number
  ): Promise<void> {
    if (approvedValue > totalValue) {
      throw new BadRequestException(
        'Valor aprovado não pode ser maior que valor total'
      );
    }
  }
}
```

#### Arquivo: `src/common/guards/business-rules.decorator.ts`

```typescript
import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { BusinessRulesService } from './business-rules.service';

export const ValidateContractActive = createParamDecorator(
  async (contractId: string, ctx: ExecutionContext) => {
    const businessRules = ctx.switchToHttp().getRequest().app.get(
      BusinessRulesService
    );
    await businessRules.validateContractActive(contractId);
  }
);
```

**Checklist Dia 4:**
- [ ] Criar `BusinessRulesService`
- [ ] Exportar em `common.module.ts`
- [ ] Criar DTOs com validações
- [ ] Commit: "feat(guards): add business rule validations"

---

### DIA 5 (Sexta): TESTES MIGRAÇÃO + AJUSTES

**Checklist:**
- [ ] Testar migrations em ambiente clean
- [ ] Testar schema integridade
- [ ] Seed data com novos models
- [ ] Ajustar qualquer erro de compilação
- [ ] Commit: "test(db): migration validation e seed update"

---

## 📅 SEMANA 2 - ENDPOINTS + TELAS

### DIA 6-7 (Segunda-Terça): ENDPOINTS BACKEND

#### CRUD - ContractService

```
Arquivo: src/modules/contracts/presentation/controllers/contract-services.controller.ts

GET    /api/contract-services
GET    /api/contract-services?contractId=...
POST   /api/contract-services
GET    /api/contract-services/:id
PUT    /api/contract-services/:id
DELETE /api/contract-services/:id
```

#### Endpoints - Validação de OS

```
Arquivo: src/modules/service-orders/presentation/controllers/service-orders.controller.ts

POST   /api/service-orders/:id/validate
  - Input: { reason?: string }
  - Output: { id, status, validatedAt, validatedBy }

POST   /api/service-orders/:id/reject
  - Input: { rejectionReason: string }
  - Output: { id, status, rejectedAt, rejectionReason }

PUT    /api/service-orders/:id/cost
  - Input: { costValue: number, description: string }
  - Output: { id, costValue, costs[] }

GET    /api/service-orders/:id/profit
  - Output: { serviceOrderId, revenue, costValue, profit, margin% }
```

#### CRUD - Medição

```
Arquivo: src/modules/measurements/presentation/controllers/measurements.controller.ts

GET    /api/measurements?contractId=...&status=...
POST   /api/measurements
  - Input: { contractId, dataInicio, dataFim, osIds?: [] }
  - Lógica: agrupa OS do período, calcula total

GET    /api/measurements/:id

POST   /api/measurements/:id/send
  - Marcar como ENVIADA

POST   /api/measurements/:id/approve
  - Input: { valorAprovado }
  - Lógica: se igual total → APROVADA, se < total → erro (usar approve-partial)

POST   /api/measurements/:id/approve-partial
  - Input: { valorAprovado, motivoRejeicao }
  - Lógica: APROVADA_PARCIALMENTE, criar Gloss automaticamente

POST   /api/measurements/:id/reject
  - Input: { motivoRejeicao }
  - Marcar como REJEITADA

POST   /api/measurements/:id/invoice
  - Gerar Invoice com valorAprovado
```

#### CRUD - Glosa

```
Arquivo: src/modules/gloss/presentation/controllers/gloss.controller.ts

GET    /api/gloss?measurementId=...
POST   /api/gloss
  - Input: { measurementId, serviceOrderId, valorCobrado, valorAprovado, motivo }

GET    /api/gloss/:id

PUT    /api/gloss/:id
  - Apenas se status=PENDENTE
```

#### Endpoints - Relatórios Básicos

```
Arquivo: src/modules/reports/presentation/controllers/reports.controller.ts

GET    /api/reports/profit-by-service-order?contractId=...
  - Retorna lista de OS com profit

GET    /api/reports/profit-by-contract?clientId=...
  - Retorna lucro total do contrato

GET    /api/reports/costs-by-type?dateFrom=...&dateTo=...
  - Breakdown de custos por tipo
```

**Checklist Dia 6-7:**
- [ ] Criar 5 controllers acima
- [ ] Implementar services de negócio
- [ ] Criar DTOs com validations
- [ ] Adicionar guards de permissão
- [ ] Testar endpoints com Postman/curl
- [ ] Commit: "feat(api): measurement, gloss, validation endpoints"

---

### DIA 8-9 (Quarta-Quinta): TELAS FRONTEND

#### React Components - Medição

```
Arquivo: frontend/src/features/measurements/pages/MeasurementListPage.tsx
- Listar medições com filtros
- Botão "Criar Medição"
- Status com cores
- Ações: ver detalhe, enviar, aprovar

Arquivo: frontend/src/features/measurements/pages/MeasurementDetailPage.tsx
- Detalhe da medição
- Lista de OS incluídas
- Valores: total, aprovado, glosado
- Buttons: enviar, aprovar (total), aprovar (parcial), rejeitar
- Gerar invoice

Arquivo: frontend/src/features/measurements/pages/MeasurementCreatePage.tsx
- Selecionar período (data início - data fim)
- Selecionar contrato
- Auto-popular OS do período
- Revisar valores
- Criar
```

#### React Components - Validação de OS

```
Arquivo: frontend/src/features/service-orders/components/ValidationModal.tsx
- Modal para validar/rejeitar OS
- Se rejeitar: campo obrigatório "motivo"
- Se validar: apenas confirma
- Buttons: validar, rejeitar, cancelar
```

#### React Components - Glosas

```
Arquivo: frontend/src/features/gloss/pages/GlossListPage.tsx
- Listar glosas
- Filtros: status, período, contrato
- Ações: ver detalhe

Arquivo: frontend/src/features/gloss/pages/GlossDetailPage.tsx
- Detalhe da glosa
- Valores: cobrado, aprovado, diferença
- Motivo
- Status
```

**Checklist Dia 8-9:**
- [ ] Criar componentes React acima
- [ ] Integrar com APIs
- [ ] Adicionar validações de forms
- [ ] Styling (usar design system existente)
- [ ] Testar navegação
- [ ] Commit: "feat(ui): measurement, validation, gloss pages"

---

### DIA 10 (Sexta): TESTES E FINALIZACAO

**Checklist:**
- [ ] Teste E2E: criar medição → enviar → aprovar → faturar
- [ ] Teste E2E: rejeição parcial → glosa
- [ ] Validações funcionam (contrato inativo, etc)
- [ ] Documentação API (Swagger)
- [ ] Documentação do fluxo
- [ ] Commit final: "test(e2e): Phase 1 validation and integration tests"
- [ ] Tag versão: `phase-1-complete`

---

## 🧪 TESTES UNITÁRIOS (paralelo)

Criar testes para cada service criado:

```typescript
// src/modules/contracts/application/services/contract-services.service.spec.ts
describe('ContractServicesService', () => {
  it('should create contract service', async () => {});
  it('should not allow duplicate serviceType in contract', async () => {});
  it('should calculate total monthly cost', async () => {});
});

// src/modules/measurements/application/services/measurement.service.spec.ts
describe('MeasurementService', () => {
  it('should create measurement from service orders', async () => {});
  it('should calculate total value from OS', async () => {});
  it('should approve total measurement', async () => {});
  it('should approve partial and create gloss', async () => {});
  it('should not allow approved value > total', async () => {});
});

// src/modules/service-orders/application/services/service-order-validation.service.spec.ts
describe('ServiceOrderValidationService', () => {
  it('should validate completed OS', async () => {});
  it('should reject OS with reason', async () => {});
  it('should calculate profit (revenue - cost)', async () => {});
});
```

---

## 📊 MÉTRICAS DE SUCESSO - FASE 1

| Métrica | Target | Checklist |
|---------|--------|-----------|
| Build sem erros | ✅ | npx nest build passes |
| Migrations aplicadas | ✅ | npx prisma migrate deploy ok |
| Testes passando | ≥80% | npm test coverage |
| Endpoints documentados | ✅ | Swagger completo |
| Fluxo E2E funcional | ✅ | Teste manual OK |
| Zero breaking changes | ✅ | Endpoints antigos ainda respondem |

---

## 💾 ROLLBACK PLAN

Se algo der errado:

```bash
# Reverter última migration
npx prisma migrate resolve --rolled-back add_cisne_models

# Reverter código (se commited)
git reset --hard HEAD~1
git push origin HEAD --force-with-lease

# Verificar integridade do banco
npx prisma db seed
npx prisma studio
```

---

## 📞 BLOCKERS POTENCIAIS

| Blocker | Probabilidade | Solução |
|---------|---------------| --------|
| Migration timeout em produção | BAIXA | Usar `--skip-generate` |
| Conflito de branch | BAIXA | Rebase antes de merge |
| Performance com muitos dados | BAIXA | Adicionar índices, usar select() |

---

## ✅ DEFINIÇÃO DE PRONTO (DoD)

Fase 1 está pronto quando:

- ✅ Todos os models criados no Prisma
- ✅ Todas as migrations testadas
- ✅ Validações de negócio implementadas
- ✅ Endpoints core funcionando
- ✅ Telas principais criadas
- ✅ Testes E2E do fluxo completo passando
- ✅ Zero breaking changes em endpoints antigos
- ✅ Documentação atualizada
- ✅ Deploy em staging validado

---

**FIM DO PLANO DETALHADO - FASE 1**

Próximas fases: [FASE 2], [FASE 3], [FASE 4]
