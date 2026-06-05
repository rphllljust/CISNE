# ✅ CHECKLIST DE IMPLEMENTAÇÃO - LEAN MANUFACTURING & CMMS

## 📋 ORDEM DE PRIORIDADE E EXECUÇÃO

---

## 🔴 FASE 0: PRÉ-REQUISITOS (BLOQUEADORES) - 1 semana

### 0.1 Corrigir Compilação do Projeto
- [ ] Mudar Prisma: SQLite → PostgreSQL
  - [ ] Editar `prisma/schema.prisma`: provider="postgresql"
  - [ ] Executar `npx prisma generate`
  - [ ] Executar `npm run build`
  - [ ] Testar `npm test`
  - **Responsável:** Dev Sênior
  - **Tempo:** 2h
  - **Status:** 🔴 CRÍTICO

### 0.2 Estabilizar Ambiente de Desenvolvimento
- [ ] Criar `.env.local` com todas as variáveis
- [ ] Testar conexão com PostgreSQL
- [ ] Verificar todos os imports de `@prisma/client`
- [ ] Executar migrations: `npx prisma migrate dev`
- **Responsável:** DevOps/Dev
  - **Tempo:** 1h
  - **Status:** 🔴 CRÍTICO

### 0.3 Adicionar Schema de Confiabilidade
```bash
# Criar schema Prisma para FailureHistory, FailureAnalysis
# Arquivo: prisma/schema.prisma
```

**Código a adicionar:**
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

enum FailureSeverity {
  MINOR
  MAJOR
  CRITICAL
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

model FailureHistory {
  id              String            @id @default(uuid())
  assetId         String
  serviceOrderId  String            @unique
  failureType     FailureType
  severity        FailureSeverity
  symptoms        String[]
  detectedAt      DateTime          @default(now())
  detectedById    String
  rootCause       String?
  rootCauseMethod RcaMethod?
  rcaDocument     Json?
  actionType      ActionType
  actionDescription String
  estimatedDowntimeMinutes Int
  failureStartedAt DateTime
  failureResolvedAt DateTime?
  mttr            Int?              // minutos
  mtbf            Int?              // horas
  previousOccurrences Int           @default(0)
  daysToLastFailure Int?

  asset          Asset             @relation(fields: [assetId], references: [id])
  serviceOrder   ServiceOrder      @relation(fields: [serviceOrderId], references: [id])
  detectedBy     User              @relation(fields: [detectedById], references: [id])
  
  createdAt      DateTime          @default(now())
  updatedAt      DateTime          @updatedAt
  deletedAt      DateTime?

  @@index([assetId])
  @@index([serviceOrderId])
  @@index([severity])
  @@index([failureType])
  @@index([failureResolvedAt])
}

model FailureAnalysis {
  id                  String    @id @default(uuid())
  failureHistoryId    String    @unique
  mttf                Int       // Mean Time To Failure (horas)
  mttr                Int       // Mean Time To Repair (minutos)
  availability        Decimal   @db.Decimal(5,4) // 0.00-1.00
  reliability         Decimal   @db.Decimal(5,4) // 0.00-1.00
  failurePattern      String?   // INCREASING, STABLE, DECREASING, RANDOM
  trend               String?
  predictedNextFailureAt DateTime?
  confidenceLevel     Decimal   @db.Decimal(3,2) // 0.00-1.00
  recommendedAction   String
  estimatedCostSavings Decimal? @db.Decimal(12,2)

  failureHistory FailureHistory @relation(fields: [failureHistoryId], references: [id])

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([failureHistoryId])
  @@index([predictedNextFailureAt])
}
```

- [ ] Criar migration: `npx prisma migrate dev --name add_failure_analysis`
- **Responsável:** Dev Sênior
- **Tempo:** 3h
- **Status:** 🔴 CRÍTICO

---

## 🟠 FASE 1: ESTRUTURA DE FLUXO (30 dias)

### 1.1 Completar Fluxo: Triagem Automática
**Endpoint:** `POST /service-orders/{id}/triage`

- [ ] Criar TriageService
  - Auto-classificação por tipo
  - Validação de dados
  - Check de disponibilidade
  - [ ] NLP para análise de sintomas (OpenAI/LocalAI)
  - [ ] Regras de auto-transição para SCHEDULED/WAITING_PARTS
  - [ ] Alerts se não triada em 30 min

```typescript
// src/modules/service-orders/application/services/triage.service.ts
@Injectable()
export class TriageService {
  async autoTriage(serviceOrderId: string): Promise<{
    recommendation: string;
    suggestedStatus: ServiceOrderStatus;
    confidence: number;
    requiredAction?: string;
  }> {
    // 1. Buscar dados da OS
    // 2. Analisar tipo de serviço
    // 3. Validar dados obrigatórios
    // 4. Check de capacidade
    // 5. Recomendar status
  }

  async applyAutoTransition(serviceOrderId: string): Promise<void> {
    // Auto-transicionar se critérios atendidos
  }
}
```

- [ ] Criar controller endpoint
- [ ] Testes E2E
- **Responsável:** Dev Sênior + Dev Júnior
- **Tempo:** 20h
- **Status:** 🟠 ALTA

### 1.2 Completar Fluxo: Planejamento com Otimização de Rota
**Endpoint:** `POST /service-orders/{id}/plan`

```typescript
interface PlanningRequest {
  technicianIds: string[];
  preferredDate: Date;
  optimizeRoute: boolean;
}

interface PlanningResponse {
  planId: string;
  estimatedDuration: number;
  estimatedTravelTime: number;
  route: {
    waypoints: GeoPoint[];
    distance: number;
    duration: number;
  };
  cost: {
    labor: Decimal;
    travel: Decimal;
    parts: Decimal;
    total: Decimal;
  };
  slaProbability: number;
}
```

- [ ] Integração com Google Maps API (ou similar)
- [ ] Algoritmo TSP para otimização
- [ ] Cálculo de custos
- [ ] Previsão de SLA
- [ ] Sugestão de técnico ideal

- **Responsável:** Dev Sênior (Backend) + Frontend
- **Tempo:** 30h
- **Status:** 🟠 ALTA

### 1.3 Completar Fluxo: Auto-Aprovação
**Endpoint:** `POST /service-orders/{id}/approve-auto` ou auto-trigger

- [ ] Implementar critérios de auto-aprovação
  - Se valor < R$ 500 → AUTO
  - Se SLA em risco → AUTO
  - Caso contrário → Enfileirar para aprovador
- [ ] Notificações de pendência
- [ ] Escalação automática se não aprovado em 24h
- [ ] Audit log de todas as aprovações

- **Responsável:** Dev Sênior
- **Tempo:** 12h
- **Status:** 🟠 ALTA

### 1.4 Completar Fluxo: Análise Pós-Conclusão
**Endpoint:** `POST /service-orders/{id}/complete-with-analysis`

- [ ] Motor de análise automático
  - [ ] Calcular MTTR, MTBF
  - [ ] Verificar reincidência
  - [ ] Gerar score de qualidade
  - [ ] Detectar padrões anômalos
- [ ] Geração automática de invoice
- [ ] Sugestões de melhoria
- [ ] RCA automático se reabertura

```typescript
async completeWithAnalysis(serviceOrderId: string, data: CompleteDto): Promise<{
  completionData: {...};
  analysis: {
    mttrContribution: number;
    mtbfImpact: number;
    qualityScore: number;
    slaDelta: number;  // Quanto faltou/sobrou para SLA
  };
  invoice: Invoice;
  suggestedActions: string[];
}> {
  // Implementar lógica
}
```

- **Responsável:** Dev Sênior
- **Tempo:** 25h
- **Status:** 🟠 ALTA

**SUBTOTAL FASE 1: 87h (~3 semanas com 2 devs)**

---

## 🔴 FASE 2: ENGENHARIA DE CONFIABILIDADE (45 dias)

### 2.1 Implementar Cálculos de Indicadores
**Services ja criados:**
- [x] ReliabilityAnalysisService (template fornecido)

- [ ] Integrar com endpoint GET `/assets/{id}/reliability`
- [ ] Cálculos de:
  - [x] MTBF (horas)
  - [x] MTTR (minutos)
  - [x] Disponibilidade
  - [x] Confiabilidade
  - [x] Padrão de Falha
  - [x] Previsão de Falha

- [ ] Dashboard em tempo real mostrando:
  - MTBF vs objetivo
  - Taxa de reincidência
  - Próxima falha prevista
  - Recomendação de ação

- **Responsável:** Dev Sênior + Frontend
- **Tempo:** 30h
- **Status:** 🔴 CRÍTICA

### 2.2 Implementar RCA (Root Cause Analysis)
**Feature: Análise de Causa Raiz**

#### 2.2.1 Método dos 5 Porquês
```typescript
interface FiveWhysSession {
  failureHistoryId: string;
  chain: Array<{
    level: 1 | 2 | 3 | 4 | 5;
    why: string;
    answer: string;
  }>;
  rootCause: string;
  contributingFactors: string[];
  preventiveAction: string;
  correctiveAction: string;
}
```

- [ ] Criar RCAService
- [ ] Endpoint: `POST /failures/{id}/rca/five-whys`
- [ ] IA auxiliar (opcional) para sugerir perguntas
- [ ] Geração de documento RCA

- **Responsável:** Dev Sênior
- **Tempo:** 15h
- **Status:** 🔴 ALTA

#### 2.2.2 Diagrama de Ishikawa
```typescript
interface IshikawaAnalysis {
  problem: string;
  categories: {
    people?: string[];
    process?: string[];
    technology?: string[];
    materials?: string[];
    environment?: string[];
    management?: string[];
  };
  rootCause: string;
  recommendations: string[];
}
```

- [ ] Criar IshikawaService
- [ ] Endpoint: `POST /failures/{id}/rca/ishikawa`
- [ ] Visualização gráfica da espinha de peixe
- [ ] Auto-geração de matriz com IA

- **Responsável:** Dev + Frontend
- **Tempo:** 20h
- **Status:** 🟠 ALTA

### 2.3 Implementar FMEA (Failure Mode & Effects Analysis)
**Endpoint:** `GET /assets/{id}/fmea`

- [ ] Gerar matriz FMEA automática
  - [ ] Severity (1-10): baseado em histórico
  - [ ] Occurrence (1-10): frequência observada
  - [ ] Detection (1-10): capacidade de detecção
  - [ ] RPN = S × O × D
- [ ] Identificar modos RPN > 200 (CRÍTICOS)
- [ ] Gerar recommendations por RPN
- [ ] Dashboard visual da matriz

```typescript
async generateFMEAMatrix(assetId: string): Promise<{
  rows: FMEARowDto[];
  criticalModes: FMEARowDto[];
  recommendations: string[];
  implementationPriority: FMEARowDto[];
}> {
  // Implementar
}
```

- **Responsável:** Dev Sênior
- **Tempo:** 25h
- **Status:** 🔴 CRÍTICA

### 2.4 Implementar Ranking de Falhas (Curva de Pareto)
**Endpoint:** `GET /assets/{id}/pareto`

- [ ] Listar falhas por tipo
- [ ] Calcular percentual acumulado
- [ ] Identificar "80/20"
- [ ] Highlight das falhas críticas
- [ ] Gerar recomendações automáticas

```typescript
async generateParetoCurve(assetId: string): Promise<{
  curve: ParetoCurveDto[];
  criticalFailures: string[];  // Top 20%
  recommendations: string[];
}> {
  // Implementar
}
```

- **Responsável:** Dev Sênior + Frontend
- **Tempo:** 12h
- **Status:** 🟠 ALTA

### 2.5 Implementar Ranking de Ativos Críticos
**Endpoint:** `GET /assets/criticality/ranking`

- [ ] Calcular CriticalityScore para todos os ativos
  - CriticalityScore = (Frequency × Severity) / (MTBF × Availability)
- [ ] Classificar como: CRITICAL, HIGH, MEDIUM, LOW
- [ ] Gerar recomendações por nível
- [ ] Dashboard mostrando top-10 críticos

```typescript
async rankAssetsCriticality(): Promise<AssetCriticalityDto[]> {
  // Implementar (template fornecido)
}
```

- **Responsável:** Dev Sênior
- **Tempo:** 15h
- **Status:** 🟠 ALTA

### 2.6 Implementar Curva ABC
**Endpoint:** `GET /assets/abc-curve`

- [ ] Agrupar ativos em 3 categorias
  - A = 20% dos ativos que causam 80% dos problemas
  - B = 30% dos ativos com impacto médio
  - C = 50% dos ativos com baixo impacto
- [ ] Gerar estratégia por categoria
- [ ] Dashboard ABC com insights

```typescript
async generateABCCurve(): Promise<{
  A: AssetCriticalityDto[];
  B: AssetCriticalityDto[];
  C: AssetCriticalityDto[];
  insights: string[];
}> {
  // Implementar (template fornecido)
}
```

- **Responsável:** Dev Sênior
- **Tempo:** 10h
- **Status:** 🟠 ALTA

**SUBTOTAL FASE 2: 127h (~4-5 semanas com 2 devs)**

---

## 🟡 FASE 3: DASHBOARDS LEAN (30 dias)

### 3.1 Dashboard Operacional
**Rota:** `GET /dashboard/operational`

**Componentes:**
- [ ] Cards KPI:
  - Total de OS abertas
  - Total atrasadas (por SLA)
  - MTTR atual
  - MTBF atual
  - Disponibilidade média
  - Reincidência
  - SLA compliance %
  - Backlog (dias)

- [ ] Gráficos:
  - Tendência MTTR (últimos 30 dias)
  - Tendência MTBF (últimos 30 dias)
  - Distribuição de falhas por tipo
  - Heatmap de falhas por hora (quando mais falham)
  - Ranking de ativos críticos (top-10)
  - Taxa de reincidência por técnico

- **Responsável:** Frontend + Backend
- **Tempo:** 20h
- **Status:** 🟡 MÉDIA

### 3.2 Dashboard Tático (Gerencial)
**Rota:** `GET /dashboard/tactical`

**Componentes:**
- [ ] Comparativos:
  - MTTR vs Meta
  - MTBF vs Meta
  - Disponibilidade vs Contrato SLA
  - Custo por OS vs Orçado
  - Produtividade técnico vs Meta
  - SLA compliance vs Histórico

- [ ] Alertas:
  - Ativos com MTBF < 168h
  - Disponibilidade < 90%
  - Reincidência > 15%
  - Custos acima do orçado
  - SLA em risco (próximo ao vencimento)

- [ ] Previsões:
  - Próximas falhas previstas (próximas 7 dias)
  - Capacidade de equipes
  - Necessidade de peças
  - Custos previstos

- **Responsável:** Frontend + Backend + BI
- **Tempo:** 25h
- **Status:** 🟡 MÉDIA

### 3.3 Dashboard Estratégico
**Rota:** `GET /dashboard/strategic`

**Componentes:**
- [ ] Indicadores de Negócio:
  - ROI de manutenção preventiva
  - Economia gerada vs plano
  - Satisfação do cliente (NPS)
  - Taxa de crescimento/regressão
  - Previsão de custos anuais

- [ ] Benchmarks:
  - Comparação vs indústria
  - Comparação vs história
  - Identificação de tendências
  - Análise de ciclos

- [ ] Roadmap de Melhorias:
  - Iniciativas em andamento
  - ROI projetado
  - Timeline de implementação
  - Status de conclusão

- **Responsável:** Frontend + Backend + Analytics
- **Tempo:** 30h
- **Status:** 🟡 MÉDIA

**SUBTOTAL FASE 3: 75h (~3 semanas com 1-2 devs)**

---

## 🟢 FASE 4: KAIZEN (Melhoria Contínua) - 30 dias

### 4.1 Módulo de Sugestões/Ideias
**Endpoints:**
- `POST /kaizen/ideas`
- `GET /kaizen/ideas?status=PENDING|APPROVED|IMPLEMENTED`
- `PATCH /kaizen/ideas/{id}/approve`
- `PATCH /kaizen/ideas/{id}/implement`

**Schema:**
```prisma
model KaizenIdea {
  id              String   @id @default(uuid())
  title           String
  description     String
  proposedBy      String   // User ID
  status          IdeaStatus  // PENDING, APPROVED, REJECTED, IMPLEMENTED
  impact          IdeaImpact  // LOW, MEDIUM, HIGH, CRITICAL
  estimatedBenefit Decimal? // R$ ou horas economizadas
  implementation  String?
  result          String?
  
  createdAt       DateTime @default(now())
  approvedAt      DateTime?
  implementedAt   DateTime?
  
  proposer User   @relation(fields: [proposedBy], references: [id])
}
```

- [ ] Criar schema
- [ ] Criar endpoints
- [ ] Notificações de aprovação
- [ ] Cálculo de impacto
- [ ] Ranking de melhores ideias

- **Responsável:** Dev Sênior
- **Tempo:** 15h
- **Status:** 🟡 MÉDIA

### 4.2 Pensamento A3
**Endpoint:** `POST /a3-thinking/create`

**Estrutura:**
```
┌─────────────────────────────────────────┐
│ A3 - Pensamento Estruturado              │
├─────────────────────────────────────────┤
│ 1. SITUAÇÃO ATUAL                       │
│    Descrição do estado presente         │
│    Dados/Métricas                       │
│                                          │
│ 2. META                                  │
│    Estado desejado                      │
│    Prazo                                │
│    Métricas de sucesso                  │
│                                          │
│ 3. CAUSA RAIZ                           │
│    Análise do problema                  │
│    Dados que suportam                   │
│                                          │
│ 4. CONTRAMEDIDAS                        │
│    Ações propostas                      │
│    Responsáveis                         │
│                                          │
│ 5. PLANO DE AÇÃO                        │
│    Timeline                             │
│    Recursos                             │
│    Riscos                               │
│                                          │
│ 6. RESULTADOS                           │
│    Obtidos vs. Meta                     │
│    Lições aprendidas                    │
└─────────────────────────────────────────┘
```

- [ ] Criar schema A3
- [ ] Endpoints CRUD
- [ ] Template pré-preenchido
- [ ] Visualização em PDF
- [ ] Workflow de aprovação
- [ ] Histórico de A3s

- **Responsável:** Dev Sênior
- **Tempo:** 20h
- **Status:** 🟡 MÉDIA

### 4.3 Gestão Visual (Kanban + Andon)
**Componentes:**

#### 4.3.1 Kanban Digital
- [ ] Board com 5 colunas:
  - TO DO (OS abertas não triadas)
  - IN PROGRESS (Técnico trabalhando)
  - WAITING (Aguardando peça/cliente)
  - REVIEW (Validação)
  - DONE (Completada)
- [ ] WIP Limits (Work In Progress)
- [ ] Drag-and-drop entre status
- [ ] Real-time updates (WebSocket)

#### 4.3.2 Andon (Alertas Visuais)
- [ ] Sistema de alertas em tempo real
  - 🔴 CRÍTICO: SLA violado, falha crítica
  - 🟠 ALTO: SLA em risco (< 50% tempo restante)
  - 🟡 MÉDIO: Capacidade baixa
  - 🟢 OK: Tudo normal

- [ ] Notificações por:
  - Cores no dashboard
  - Sons (opcional)
  - Push notifications
  - Email

- [ ] Escalação automática

- **Responsável:** Frontend + Backend
- **Tempo:** 25h
- **Status:** 🟡 MÉDIA

**SUBTOTAL FASE 4: 60h (~2-3 semanas com 1-2 devs)**

---

## 📊 CRONOGRAMA CONSOLIDADO

| Fase | Duração | Esforço | Período |
|------|---------|---------|---------|
| 0. Bloqueadores | 1 sem | 6h | Semana 1 |
| 1. Fluxo OS | 3 sem | 87h | Semanas 2-4 |
| 2. Confiabilidade | 5 sem | 127h | Semanas 5-9 |
| 3. Dashboards | 3 sem | 75h | Semanas 10-12 |
| 4. Kaizen | 3 sem | 60h | Semanas 13-15 |
| **TOTAL** | **15 semanas** | **355h** | **3-4 meses** |

**Com equipe de 2 devs full-time:**
- 2 devs × 160h/mês = 320h/mês
- 355h / 320h ≈ **1.1 mês ≈ 4-5 semanas com ritmo de 70h/semana**

---

## 🎯 CRITÉRIOS DE SUCESSO

### Ao final da implementação, o sistema deve:

- [ ] Reduzir tempo de abertura → conclusão de 510 min para 100 min (5x)
- [ ] Aumentar SLA compliance para > 95%
- [ ] Reduzir reincidência de falhas para < 10%
- [ ] Reduzir desperdício de transporte em 40% (otimização de rotas)
- [ ] Implementar manutenção preventiva em 80% dos ativos críticos
- [ ] Reduzir MTTR em 30%
- [ ] Aumentar MTBF em 40%
- [ ] Disponibilidade > 98% para ativos críticos
- [ ] Satisfação do técnico > 4/5
- [ ] Satisfação do cliente > 4.5/5

---

## 💰 VALOR ESPERADO

**Redução de Desperdícios:**
- Espera: R$ 50.000/mês
- Transporte: R$ 30.000/mês
- Movimentação: R$ 164.000/mês
- Processamento: R$ 50.000/mês
- Retrabalho: R$ 150.000/mês
- Defeitos: R$ 200.000/mês
- Talentos: R$ 60.000/mês
- Estoque: R$ 10.000/mês

**TOTAL: R$ 714.000/mês ou R$ 8.568.000/ano**

**ROI:** Com investimento de 355h × R$ 300/h = R$ 106.500
**Payback:** < 1 semana

---

**Data de Criação:** 04/06/2026  
**Próxima Revisão:** A cada fase concluída  
**Status:** 🔄 Em Planejamento
