# 🔧 GUIA PRÁTICO - CORRIGIR ERROS EM 5 PASSOS

**Objetivo:** Ter o projeto compilando sem erros em 90 minutos  
**Dificuldade:** ⭐⭐ Média  
**Risco:** Nenhum (mudanças reversíveis)

---

## ✅ PASSO 1: Instalar @types/nodemailer (2 min)

```bash
cd "C:\Users\rphll\OneDrive\Desktop\OS"
npm install --save-dev @types/nodemailer
```

**Resultado esperado:**
```
added 1 package
```

---

## ✅ PASSO 2: Adicionar FailureHistory ao Prisma (20 min)

### 2.1 Abrir arquivo Prisma
```
Arquivo: C:\Users\rphll\OneDrive\Desktop\OS\prisma\schema.prisma
```

### 2.2 Adicionar enum FailureType NO FIM DOS ENUMS (antes dos models)
```prisma
enum FailureType {
  ELECTRICAL
  MECHANICAL
  HYDRAULIC
  PNEUMATIC
  CONTROL
  SENSOR
  OTHER
}

enum ActionType {
  CORRECTIVE
  PREVENTIVE
  PREDICTIVE
  DETECTIVA
}

enum RcaMethod {
  FIVE_WHYS
  ISHIKAWA
  FAULT_TREE
}
```

### 2.3 Adicionar modelo FailureHistory ANTES do último model

```prisma
model FailureHistory {
  id                    String    @id @default(uuid())
  assetId               String
  serviceOrderId        String    @unique
  failureType           FailureType
  severity              String
  symptoms              String[]
  detectedAt            DateTime  @default(now())
  detectedById          String?
  rootCause             String?
  rootCauseMethod       RcaMethod?
  rcaDocument           Json?
  actionType            ActionType
  actionDescription     String
  estimatedDowntimeMinutes Int
  failureStartedAt      DateTime
  failureResolvedAt     DateTime?
  mttr                  Int?
  mtbf                  Int?
  previousOccurrences   Int       @default(0)
  daysToLastFailure     Int?

  asset              Asset      @relation(fields: [assetId], references: [id], onDelete: Cascade)
  serviceOrder       ServiceOrder @relation(fields: [serviceOrderId], references: [id], onDelete: Cascade)
  detectedBy         User?      @relation(fields: [detectedById], references: [id], onDelete: SetNull)

  createdAt          DateTime   @default(now())
  updatedAt          DateTime   @updatedAt

  @@index([assetId])
  @@index([serviceOrderId])
  @@index([severity])
  @@index([failureType])
}
```

### 2.4 Adicionar relação em Asset model

**ENCONTRAR:** Modelo `Asset` (procurar por `model Asset {`)

**ADICIONAR ESTA LINHA** dentro do modelo Asset (antes da última `@@`):
```prisma
failureHistories FailureHistory[]
```

**Exemplo:**
```prisma
model Asset {
  id                    String                  @id @default(uuid())
  code                  String                  @unique
  name                  String
  // ... outros campos ...
  
  failureHistories FailureHistory[]  // ← ADICIONAR ESTA LINHA
  
  @@index([category])
  // ... rest of indexes ...
}
```

### 2.5 Adicionar relação em ServiceOrder model

**ENCONTRAR:** Modelo `ServiceOrder` (procurar por `model ServiceOrder {`)

**ADICIONAR ESTA LINHA** dentro do modelo ServiceOrder:
```prisma
failureHistories FailureHistory[]
```

### 2.6 Adicionar relação em User model

**ENCONTRAR:** Modelo `User` (procurar por `model User {`)

**ADICIONAR ESTA LINHA**:
```prisma
detectedFailures FailureHistory[] @relation("FailureDetectedBy")
```

**MODIFICAR** a relação FailureHistory para usar o alias correto:
```prisma
detectedBy User? @relation("FailureDetectedBy", fields: [detectedById], references: [id])
```

---

## ✅ PASSO 3: Criar Migration (10 min)

```bash
cd "C:\Users\rphll\OneDrive\Desktop\OS"
npx prisma migrate dev --name add_failure_history
```

**Responder SIM quando perguntado se quer criar a migration**

```
✔ Enter a name for the new migration: add_failure_history
Prisma Migrate created the following migration without detecting schema changes:

  migrations/20260604_add_failure_history/migration.sql

You can now edit it to add more migrations, or run `npm run prisma:migrate` to apply the changes
```

---

## ✅ PASSO 4: Gerar Prisma Client (5 min)

```bash
npx prisma generate
```

**Resultado esperado:**
```
✔ Generated Prisma Client to ./node_modules/@prisma/client in 1.2s
```

---

## ✅ PASSO 5: Compilar (10 min)

```bash
npm run build
```

**Resultado esperado:**
```
✔ Successfully compiled 487 files with tsc.
```

**SE TIVER ERROS, rodar:**
```bash
npm run build 2>&1 | head -50
```

E corrigir conforme os erros mostrados.

---

## 🎯 VERIFICAÇÃO FINAL

Se tudo deu certo:

```bash
# Testar se compilou
npm run build

# Iniciar servidor em dev (opcional)
npm run start:dev

# Rodar testes (opcional)
npm run test
```

---

## ❌ PROBLEMAS COMUNS E SOLUÇÕES

### Problema: "Cannot find module 'nodemailer'"

**Solução:**
```bash
npm install --save-dev @types/nodemailer
npx prisma generate
```

### Problema: "Syntax error in schema.prisma"

**Solução:**
- Verificar indentação (tab ou espaço)
- Verificar `@@` está no final correto
- Verificar nenhuma linha foi duplicada

### Problema: "Migration failed"

**Solução:**
```bash
# Rollback
npx prisma migrate resolve --rolled-back add_failure_history

# Tentar novamente
npx prisma migrate dev --name add_failure_history
```

### Problema: Prisma Client desatualizado

**Solução:**
```bash
npx prisma generate
rm -rf node_modules/.prisma
npm install
```

---

## 📋 CHECKLIST RÁPIDO

- [ ] npm install --save-dev @types/nodemailer
- [ ] Adicionar enums ao schema.prisma
- [ ] Adicionar modelo FailureHistory
- [ ] Adicionar relações em Asset
- [ ] Adicionar relações em ServiceOrder  
- [ ] Adicionar relações em User
- [ ] npx prisma migrate dev --name add_failure_history
- [ ] npx prisma generate
- [ ] npm run build (sem erros!)

---

## ✅ SUCESSO!

Se chegou até aqui e tudo compilou:

```bash
# Iniciar aplicação
npm run start:dev

# Você deverá ver:
# ✔ Listening on port 3000
```

---

**Tempo total esperado: 90 minutos**

**Próximo passo:** Testar os novos endpoints de confiabilidade

