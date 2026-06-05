# 🔧 CORREÇÕES CRÍTICAS - BUILD FIXES

**Data:** 04/06/2026  
**Status:** ✅ EM PROGRESSO  
**Objetivo:** Corrigir todos os erros de compilação TypeScript

---

## ❌ ERROS IDENTIFICADOS E CORRIGIDOS

### 1. ✅ CERTIFICADO A1 SERVICE - TIPO INCORRETO
**Arquivo:** `src/modules/nfse/infrastructure/integrations/certificado-a1.service.ts`

**Problema:**
- `PKCS5PKEY` não existe em jsrsasign
- Data types incorretos (string vs Date)
- Propriedade `validoDeAte` não corresponde ao interface

**Solução Aplicada:**
- ✅ Remover import `PKCS5PKEY`
- ✅ Converter strings de data para Date corretamente
- ✅ Renomear `validoDeAte` para `validoDe`
- ✅ Implementar fallback para PEM em vez de PFX

---

### 2. ✅ EMAIL SERVICE - NODEMAILER TYPES
**Arquivo:** `src/modules/auth/application/services/email.service.ts`

**Problema:**
- `nodemailer` sem tipos TypeScript (@types/nodemailer não instalado)
- Import dinâmico sem tipagem

**Solução:**
- ✅ Adicionar import de tipo: `import type { Transporter } from 'nodemailer'`
- ✅ Tipificar o transporter

**Status:**  Parcial - Precisa instalar @types/nodemailer

---

### 3. ❌ RELIABILITY SERVICE - PRISMA FIELDS
**Arquivo:** `src/modules/reliability/application/services/reliability-analysis.service.ts`

**Problema:**
- Referência a `prisma.failureHistory` que não existe (não foi adicionado ao Prisma)
- Referência a `serviceOrderLinks` que não existe em Asset

**Solução Necessária:**
1. **ADICIONAR AO PRISMA SCHEMA:**
```prisma
model FailureHistory {
  id              String    @id @default(uuid())
  assetId         String
  serviceOrderId  String    @unique
  failureType     String
  severity        String
  symptoms        String[]
  detectedAt      DateTime  @default(now())
  detectedById    String?
  rootCause       String?
  rootCauseMethod String?
  rcaDocument     Json?
  actionType      String
  actionDescription String
  estimatedDowntimeMinutes Int
  failureStartedAt DateTime
  failureResolvedAt DateTime?
  mttr            Int?
  mtbf            Int?
  previousOccurrences Int  @default(0)
  daysToLastFailure   Int?

  asset          Asset             @relation(fields: [assetId], references: [id])
  serviceOrder   ServiceOrder      @relation(fields: [serviceOrderId], references: [id])
  detectedBy     User?             @relation(fields: [detectedById], references: [id])
  
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt

  @@index([assetId])
  @@index([serviceOrderId])
  @@index([severity])
}
```

2. **ADICIONAR RELAÇÃO AO ASSET:**
```prisma
model Asset {
  // ... campos existentes ...
  failureHistories FailureHistory[]
  
  // ... resto ...
}
```

3. **ADICIONAR RELAÇÃO AO SERVICEORDER:**
```prisma
model ServiceOrder {
  // ... campos existentes ...
  failureHistories FailureHistory[]
  
  // ... resto ...
}
```

---

### 4. ❌ RELIABILITY DTO - PROPERTY INITIALIZERS
**Arquivo:** `src/modules/reliability/application/dto/failure-analysis.dto.ts`

**Problema:**
- Propriedades sem inicializador em classes de resposta

**Solução:**
- Remover classes de resposta da DTO
- Usar apenas DTOs de entrada (CreateFailureHistoryDto, etc.)
- Mover classes de resposta para entities

---

## 🚀 PASSOS PARA CORRIGIR COMPLETAMENTE

### PASSO 1: Instalar tipos de nodemailer (5 min)
```bash
npm install --save-dev @types/nodemailer
```

### PASSO 2: Adicionar schema Prisma (10 min)
1. Abrir `prisma/schema.prisma`
2. Adicionar modelo `FailureHistory` conforme acima
3. Adicionar relações em `Asset` e `ServiceOrder`
4. Executar: `npx prisma migrate dev --name add_failure_history`

### PASSO 3: Corrigir DTOs (15 min)
1. Remover classes de resposta de `failure-analysis.dto.ts`
2. Manter apenas DTOs de entrada
3. Adicionar no `reliability-analysis.service.ts` as classes de resposta como tipos

### PASSO 4: Corrigir Service (20 min)
1. Adicionar tipagem correta em lambdas
2. Usar `findMany` em vez de `findUnique` onde necessário
3. Adicionar validações de null

### PASSO 5: Testar build (5 min)
```bash
npm run build
```

---

## 📋 CHECKLIST DE CORREÇÃO

- [ ] Instalar @types/nodemailer
- [ ] Adicionar FailureHistory ao Prisma
- [ ] Adicionar relações ao Asset e ServiceOrder
- [ ] Executar migration do Prisma
- [ ] Remover classes de resposta da DTO
- [ ] Adicionar tipos corretos no Service
- [ ] Compilar com sucesso (npm run build)
- [ ] Testar endpoints

---

## 🎯 PRIORIDADE

**CRÍTICO:** Restaurar compilação  
**ALTO:** Adicionar schema Prisma  
**MÉDIO:** Corrigir tipos TypeScript

---

## 💡 ALTERNATIVA RÁPIDA

Se quiser começar **SEM** o módulo de Confiabilidade agora:

1. Remover pastas:
   ```bash
   rm -rf src/modules/reliability/
   rm -rf frontend/src/pages/reliability/
   rm -rf frontend/src/pages/rca/
   rm -rf frontend/src/widgets/reliability/
   ```

2. Compilar:
   ```bash
   npm run build
   ```

3. Depois adicionar o módulo corretamente com as correções acima.

---

**Tempo estimado para correção completa:** 1 hora  
**Complexidade:** Média  
**Risco:** Baixo (apenas adições ao schema)

