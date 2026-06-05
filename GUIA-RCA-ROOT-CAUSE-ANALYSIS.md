# 🔍 GUIA COMPLETO: ROOT CAUSE ANALYSIS (RCA)

## 📚 ÍNDICE
1. O que é RCA
2. Quando fazer RCA
3. Métodos de RCA
4. Implementação Técnica
5. Casos de Uso Práticos
6. Fluxo de Integração com OS

---

## 1️⃣ O QUE É RCA (ROOT CAUSE ANALYSIS)

### Definição Simples
RCA é a busca sistemática pela **causa fundamental** de um problema, não apenas pelo sintoma.

### Exemplo de Diferença

```
❌ ABORDAGEM ERRADA (Sintoma):
   "Motor do compressor não liga"
   Ação: Trocar motor
   Custo: R$ 15.000
   Resultado: Continua travando 3 meses depois

✅ ABORDAGEM CORRETA (Causa Raiz):
   "Motor não liga porque:
    1. Não tinha óleo → 2. Óleo venceu → 
    3. Falta de plano de manutenção → 
    4. Falta de sistema de alerta"
   
   Ação: Implementar troca de óleo a cada 500h + alerta automático
   Custo: R$ 200
   Resultado: Problema resolvido permanentemente
   Economia: R$ 14.800
```

### Objetivos da RCA

| Objetivo | Benefício |
|----------|-----------|
| Identificar causa raiz | Evita reincidência |
| Entender sistema inteiro | Melhora outras áreas |
| Implementar prevenção | Reduz custos |
| Documentar aprendizado | Cria base de conhecimento |
| Empoderar equipes | Melhora autonomia |

---

## 2️⃣ QUANDO FAZER RCA

### Situações Obrigatórias

```
🔴 CRÍTICO - RCA Obrigatória Imediata:
   • Acidente com lesão
   • Violação de SLA crítica
   • Perda financeira > R$ 50.000
   • Falha de equipamento crítico
   • Reincidência (3ª falha no mesmo item)
   • Parada de operação > 4 horas

🟠 ALTO - RCA Necessária (24h):
   • Falha recorrente (2ª vez)
   • Custo > R$ 10.000
   • Cliente insatisfeito
   • Capacidade reduzida

🟡 MÉDIO - RCA Recomendada (1 semana):
   • Padrão de comportamento anômalo
   • Custo > R$ 1.000
   • Afeta múltiplos equipamentos
   • Tendência de piorar
```

### Processo de Decisão

```
FALHA OCORREU
       │
       ▼
É uma reincidência?
       │
   SIM │ NÃO
   ┌───┴────┐
   ▼        ▼
RCA 🔴    Custo > R$ 10k?
IMEDIATA  │
          SIM │ NÃO
          ┌───┴────┐
          ▼        ▼
        RCA 🟠    Padrão anômalo?
        24h       │
                SIM │ NÃO
                ┌───┴───┐
                ▼       ▼
              RCA 🟡  Apenas registro
              1 semana  de falha
```

---

## 3️⃣ MÉTODOS DE RCA

### MÉTODO 1: OS 5 PORQUÊS (5 Whys)

#### ✅ Quando Usar
- Problemas simples a moderados
- Análise rápida (< 1 hora)
- Equipe pequena
- Não há muitas variáveis

#### ❌ Quando NÃO Usar
- Problemas complexos
- Múltiplas causas interagindo
- Sistemas críticos
- Processos sofisticados

#### 📋 Passo a Passo

```
PROBLEMA INICIAL: Compressor não funciona

POR QUÊ #1?
├─ Resposta: Porque travou
├─ Evidência: Sem movimento do pistão
└─ → Próxima pergunta

POR QUÊ #2?
├─ Resposta: Porque o óleo evaporou
├─ Evidência: Óleo muito baixo, sem proteção
└─ → Próxima pergunta

POR QUÊ #3?
├─ Resposta: Porque óleo não foi trocado
├─ Evidência: Óleo tem 3 anos (vencido)
└─ → Próxima pergunta

POR QUÊ #4?
├─ Resposta: Porque não há plano de manutenção
├─ Evidência: Sem agendamento automático
└─ → Próxima pergunta

POR QUÊ #5?
├─ Resposta: Porque sistema não existe
├─ Evidência: Sem base de conhecimento
└─ → CAUSA RAIZ

CAUSA RAIZ: Falta de sistema de gestão de manutenção
```

#### 💻 Implementação Técnica

```typescript
// src/modules/reliability/application/services/five-whys.service.ts

interface WhyLevel {
  level: 1 | 2 | 3 | 4 | 5;
  why: string;
  answer: string;
  evidence: string;
  nextWhy?: string;
}

@Injectable()
export class FiveWhysService {
  async conductFiveWhys(
    failureHistoryId: string,
    initialproblem: string
  ): Promise<FiveWhysAnalysis> {
    const analysis: WhyLevel[] = [];
    
    let currentWhy = `Por quê: "${initialproblem}"?`;
    let currentAnswer = '';

    for (let level = 1; level <= 5; level++) {
      // Poderia ser IA auxiliar para sugerir perguntas
      // ou condutor humano (técnico + supervisor)

      const response = await this.conductWhyLevel(
        level,
        currentWhy,
        failureHistoryId
      );

      analysis.push({
        level: level as 1 | 2 | 3 | 4 | 5,
        why: currentWhy,
        answer: response.answer,
        evidence: response.evidence,
        nextWhy: response.nextWhy
      });

      currentWhy = response.nextWhy || '';
      
      if (!response.nextWhy) break;
    }

    // Extrair causa raiz (última resposta com evidência)
    const rootCause = analysis[analysis.length - 1].answer;
    const contributingFactors = analysis.map(a => a.answer);

    // Gerar plano de ação
    const preventiveAction = await this.generatePreventiveAction(
      rootCause,
      contributingFactors
    );

    return {
      failureHistoryId,
      analysis,
      rootCause,
      contributingFactors,
      preventiveAction,
      correctiveAction: await this.generateCorrectiveAction(rootCause)
    };
  }

  private async conductWhyLevel(
    level: number,
    question: string,
    failureId: string
  ): Promise<{
    answer: string;
    evidence: string;
    nextWhy?: string;
  }> {
    // Interface para usuário responder
    // Ou assistência de IA

    return {
      answer: '...',
      evidence: '...',
      nextWhy: '...'
    };
  }

  private async generatePreventiveAction(
    rootCause: string,
    factors: string[]
  ): Promise<string> {
    // Gerar ação preventiva baseado em causa raiz
    // Exemplo: "Implementar alerta de óleo vencido"
    return '';
  }

  private async generateCorrectiveAction(rootCause: string): Promise<string> {
    // Ação imediata para resolver
    return '';
  }
}
```

---

### MÉTODO 2: DIAGRAMA DE ISHIKAWA (Fishbone)

#### ✅ Quando Usar
- Problemas moderados a complexos
- Análise em grupo
- Múltiplas variáveis envolvidas
- Brainstorming estruturado

#### ❌ Quando NÃO Usar
- Problemas muito simples
- Falta de tempo
- Poucos participantes

#### 📊 Estrutura das 6 Causas

```
                            PROBLEMA
                              │
        ┌───────────────────────┼───────────────────────┐
        │                       │                       │
     PESSOAS              PROCESSO               MATERIAIS
        │                       │                       │
    ┌───┴───┐          ┌────────┴────────┐         ┌────┴────┐
    │       │          │                 │         │         │
  Falta   Treino   Sem plano        Sem     Óleo    Peça
  treino  vencido   manut.        automação vencido  errada

        │                       │                       │
    PESSOAS              PROCESSO               MATERIAIS
        │                       │                       │
        └───────────────────────┼───────────────────────┘
                                │
                            ┌───┴────┐
                            │        │
                         TECNOLOGIA  AMBIENTE
                            │        │
                         ┌──┴──┐   ┌─┴──┐
                         │     │   │    │
                       Sensor  Vibr Temp Umid
                       ruim    alta alto alta
```

#### 💻 Implementação

```typescript
interface IshikawaCategory {
  name: 'people' | 'process' | 'technology' | 'materials' | 'environment' | 'management';
  displayName: string;
  factors: Array<{
    factor: string;
    details?: string;
    likelihood?: 'high' | 'medium' | 'low';
  }>;
}

@Injectable()
export class IshikawaService {
  async analyzeFailure(
    failureHistoryId: string,
    problem: string
  ): Promise<IshikawaAnalysis> {
    const categories: IshikawaCategory[] = [
      {
        name: 'people',
        displayName: 'Pessoas',
        factors: [
          { factor: 'Falta de treinamento', likelihood: 'high' },
          { factor: 'Fadiga do operador', likelihood: 'medium' },
          { factor: 'Falta de experience', likelihood: 'medium' }
        ]
      },
      {
        name: 'process',
        displayName: 'Processo',
        factors: [
          { factor: 'Sem procedimento documentado', likelihood: 'high' },
          { factor: 'Falta de checkpoints', likelihood: 'high' },
          { factor: 'Sem validação de qualidade', likelihood: 'medium' }
        ]
      },
      {
        name: 'materials',
        displayName: 'Materiais',
        factors: [
          { factor: 'Óleo vencido', likelihood: 'high' },
          { factor: 'Peça fora de especificação', likelihood: 'medium' },
          { factor: 'Fornecedor inadequado', likelihood: 'low' }
        ]
      },
      {
        name: 'technology',
        displayName: 'Tecnologia',
        factors: [
          { factor: 'Sensor com falha', likelihood: 'medium' },
          { factor: 'Calibração perdida', likelihood: 'high' },
          { factor: 'Controlador obsoleto', likelihood: 'medium' }
        ]
      },
      {
        name: 'environment',
        displayName: 'Ambiente',
        factors: [
          { factor: 'Temperatura acima do limite', likelihood: 'medium' },
          { factor: 'Umidade excessiva', likelihood: 'medium' },
          { factor: 'Vibração estrutural', likelihood: 'high' }
        ]
      },
      {
        name: 'management',
        displayName: 'Gestão',
        factors: [
          { factor: 'Falta de plano de manutenção', likelihood: 'high' },
          { factor: 'Sem KPIs de confiabilidade', likelihood: 'high' },
          { factor: 'Orçamento insuficiente', likelihood: 'medium' }
        ]
      }
    ];

    // Usuário marca quais fatores aplicam
    const selectedFactors = await this.gatherUserInput(categories);

    // Gerar causa raiz a partir dos mais críticos
    const rootCause = this.identifyRootCause(selectedFactors);

    return {
      problem,
      categories,
      selectedFactors,
      rootCause,
      recommendations: this.generateRecommendations(rootCause)
    };
  }

  private identifyRootCause(
    factors: Array<{ category: string; factor: string; likelihood: string }>
  ): string {
    // Combinar fatores de alta likelihood
    // Priorizar management e process
    return 'Causa Raiz Identificada';
  }

  private generateRecommendations(rootCause: string): string[] {
    // Gerar plano de ação específico
    return [];
  }
}
```

---

### MÉTODO 3: ÁRVORE DE FALHAS (Fault Tree Analysis)

#### ✅ Quando Usar
- Sistemas complexos
- Análise probabilística necessária
- Múltiplas combinações de falhas
- Sistemas críticos de segurança

#### ❌ Quando NÃO Usar
- Problemas simples
- Falta de dados históricos
- Falta de tempo

#### 📊 Estrutura

```
                   ┌─────────────────────────────┐
                   │ EQUIPAMENTO NÃO FUNCIONA    │
                   └──────────────┬──────────────┘
                                  │
                    ┌─────────────┴─────────────┐
                    │ (PORTÃO OU)               │
                    │                           │
        ┌───────────▼──────────┐  ┌─────────────▼──────────┐
        │ SEM ALIMENTAÇÃO      │  │ INTERNO COM FALHA      │
        │ (PORTA E)            │  │ (PORTA OU)             │
        │                      │  │                        │
    ┌───┴────┐         ┌───────┴─────────────────────┐
    │         │         │             │               │
┌───▼──┐ ┌───▼──┐   ┌──▼──┐      ┌──▼──┐       ┌────▼──┐
│ Cabo │ │Fusível│  │Motor│      │Óleo │       │Controle│
│ Roto │ │Queimad│  │Travd│      │Venc │       │Falha   │
└──────┘ └───────┘  └─────┘      └─────┘       └────────┘

Probabilidades:
P(Cabo) = 0.001
P(Fusível) = 0.005
P(Motor) = 0.008
P(Óleo) = 0.010

P(SEM ALIMENTAÇÃO) = P(Cabo) + P(Fusível) = 0.006
P(INTERNO) = P(Motor) + P(Óleo) + P(Control) = 0.028

P(TOTAL) = P(Sem Alim) + P(Interno) - P(ambos)
         ≈ 0.034 = 3.4%
         
Significa: 3.4% de chance de não funcionar em qualquer dia
```

#### 💻 Implementação

```typescript
interface FaultTreeNode {
  id: string;
  description: string;
  type: 'TOP_EVENT' | 'GATE_OR' | 'GATE_AND' | 'BASIC_EVENT' | 'UNDEVELOPED';
  probability?: number;  // Para basic events
  parents: string[];
  children: string[];
}

@Injectable()
export class FaultTreeService {
  async analyzeFaultTree(
    assetId: string,
    rootProblem: string
  ): Promise<{
    tree: FaultTreeNode[];
    topEventProbability: number;
    criticalPaths: string[][];
    minimumCutSets: string[][];
    recommendations: string[];
  }> {
    // Construir árvore
    // Calcular probabilidades recursivamente
    // Identificar caminhos críticos
    // Gerar cut sets mínimos
    
    return {
      tree: [],
      topEventProbability: 0.034,
      criticalPaths: [['Motor', 'Óleo']],
      minimumCutSets: [['Motor'], ['Óleo']],
      recommendations: ['Implementar backup de óleo', 'Monitorar vibrações']
    };
  }

  private calculateNodeProbability(node: FaultTreeNode): number {
    if (node.type === 'BASIC_EVENT') {
      return node.probability || 0;
    }

    if (node.type === 'GATE_OR') {
      // P(A or B) = P(A) + P(B) - P(A and B)
      return 0;  // Implementar
    }

    if (node.type === 'GATE_AND') {
      // P(A and B) = P(A) * P(B)
      return 0;  // Implementar
    }

    return 0;
  }

  private findMinimumCutSets(tree: FaultTreeNode[]): string[][] {
    // Algoritmo de busca para encontrar combinações mínimas de eventos
    // que levam ao evento topo
    return [];
  }
}
```

---

## 4️⃣ IMPLEMENTAÇÃO TÉCNICA

### Fluxo Completo de RCA no Sistema

```
┌──────────────────────────┐
│ FALHA DETECTADA          │
│ (FailureHistory criada)  │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│ CLASSIFICAR SEVERIDADE   │
│ MINOR/MAJOR/CRITICAL     │
└────────────┬─────────────┘
             │
             ▼
      É REINCIDÊNCIA?
      ou CRITICAL?
      ou Custo > R$10k?
             │
         SIM │
             ▼
┌──────────────────────────────────┐
│ INICIAR RCA                      │
│ POST /failures/{id}/rca-session  │
└────────────┬─────────────────────┘
             │
      ┌──────┴──────┐
      │             │
      ▼             ▼
┌──────────┐  ┌──────────┐
│ 5 Porquês│  │Ishikawa  │
└─────┬────┘  └─────┬────┘
      │             │
      └──────┬──────┘
             ▼
┌──────────────────────────┐
│ DOCUMENTAR ANÁLISE       │
│ rootCause                │
│ contributingFactors      │
│ preventiveAction         │
│ correctiveAction         │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│ CRIAR PLANO DE AÇÃO      │
│ Responsável              │
│ Deadline                 │
│ Orçamento                │
│ KPI de Sucesso           │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│ IMPLEMENTAR CORREÇÃO     │
│ Com rastreamento         │
│ Com validação            │
└────────────┬─────────────┘
             │
             ▼
┌──────────────────────────┐
│ VERIFICAÇÃO POSTERIOR    │
│ Pós 30/60/90 dias        │
│ Taxa de reincidência     │
│ Custo economizado        │
└──────────────────────────┘
```

### Schema de Banco de Dados

```prisma
model RCASession {
  id                String    @id @default(uuid())
  failureHistoryId  String    @unique
  method            RcaMethod  // FIVE_WHYS, ISHIKAWA, FAULT_TREE
  
  // Análise
  rootCause         String
  contributingFactors String[]
  analysis          Json      // Detalhes do método aplicado
  
  // Plano de Ação
  preventiveAction   String
  correctiveAction   String
  
  // Rastreamento
  initiatedBy       String    // User ID
  assignedTo        String?   // User ID
  status            RCAStatus // OPEN, IN_PROGRESS, COMPLETED, VERIFIED
  completedAt       DateTime?
  verifiedAt        DateTime?
  
  // Resultado
  costSavings       Decimal?  @db.Decimal(12,2)
  reincidenceCheck  Boolean   @default(false)  // Falha novamente?
  lessonsLearned    String?
  
  createdAt         DateTime  @default(now())
  updatedAt         DateTime  @updatedAt
  
  failureHistory FailureHistory @relation(fields: [failureHistoryId], references: [id])
  initiator User @relation("RCAInitiator", fields: [initiatedBy], references: [id])
  assignee User? @relation("RCAAssignee", fields: [assignedTo], references: [id])
  
  @@index([status])
  @@index([failureHistoryId])
}

enum RCAStatus {
  OPEN            // Aberta, aguardando investigação
  IN_PROGRESS     // Investigação em andamento
  COMPLETED       // Análise completa, aguardando implementação
  VERIFIED        // Verificada após 30+ dias (sem reincidência)
  INCONCLUSIVE    // Não foi possível determinar causa raiz
}
```

### Endpoints REST

```typescript
// POST /failures/{failureHistoryId}/rca
// Iniciar nova RCA

// POST /failures/{failureHistoryId}/rca/five-whys
// Conduzir análise dos 5 Porquês

// POST /failures/{failureHistoryId}/rca/ishikawa
// Conduzir análise de Ishikawa

// POST /failures/{failureHistoryId}/rca/fault-tree
// Construir árvore de falhas

// GET /failures/{failureHistoryId}/rca
// Obter análise completa

// PATCH /rca/{rcaSessionId}/complete
// Marcar RCA como completa

// PATCH /rca/{rcaSessionId}/verify
// Verificar resultado (30+ dias depois)

// GET /rca/statistics
// Dashboard de efetividade de RCA
```

---

## 5️⃣ CASOS DE USO PRÁTICOS

### CASO 1: Compressor não funciona (Simples)

**Método:** 5 Porquês

```
Problema: Compressor não liga
Por quê? → Motor não gira
Por quê? → Óleo congelou
Por quê? → Óleo em clima frio
Por quê? → Sem aquecedor de resistência
Por quê? → Falta de especificação correta na compra

Causa Raiz: Especificação inadequada para clima local
Ação: Instalar aquecedor, usar óleo adequado, alterar especificação de compra
Custo: R$ 1.500
Economia: Evitar 10 falhas/ano × R$ 2.000 = R$ 20.000
ROI: 1.233%
```

---

### CASO 2: Sensor lê valores errados (Moderado)

**Método:** Ishikawa

```
CATEGORIAS AFETADAS:
- Pessoas: Sem calibração periódica
- Processo: Sem plano de validação
- Tecnologia: Sensor fora de especificação
- Materiais: Óleo no sensor (sujeira)
- Ambiente: Vibração excessiva
- Gestão: Sem SOP de manutenção do sensor

Causa Raiz Multifatorial:
  1. Falta de calibração periódica (processo)
  2. Ambiente com muita vibração (estrutural)
  3. Sem limpeza preventiva (procedimento)

Ações:
  - Calibrar a cada 500h (preventiva)
  - Instalar amortecedor de vibração (corretiva)
  - Criar SOP de limpeza semanal (detectiva)

Custo: R$ 5.000
Economia: Evitar 5 falhas/ano × R$ 3.000 = R$ 15.000
```

---

### CASO 3: Equipamento falha aleatoriamente (Complexo)

**Método:** Árvore de Falhas + Estatística

```
TOP EVENT: Parada de operação

Causas potenciais:
1. Falha elétrica (20% de probabilidade)
   - Cabo solto (0.001)
   - Fusível (0.005)
   - Contator (0.008)

2. Falha mecânica (30% de probabilidade)
   - Rolamento (0.015)
   - Correia (0.010)
   - Eixo (0.005)

3. Falha de controle (15% de probabilidade)
   - PLC (0.008)
   - Sensor (0.005)
   - Comunicação (0.002)

Probabilidade total ≈ 65% / ano = 1 falha a cada 6 semanas

Análise de Sensibilidade:
- Se reduzir falha elétrica em 80% → 52% / ano
- Se reduzir falha mecânica em 80% → 35% / ano
- Se reduzir ambas em 80% → 13% / ano (Meta)

Ações de Impacto Máximo:
  1. Preventiva de rolamento (R$ 3.000) → -30%
  2. Calibração de sensores (R$ 500) → -10%
  3. Preditiva de vibração (R$ 2.000) → -20%
```

---

## 6️⃣ FLUXO DE INTEGRAÇÃO COM OS

### Integração Automática

```typescript
// src/modules/service-orders/application/services/failure-integration.service.ts

@Injectable()
export class FailureIntegrationService {
  
  /**
   * Ao marcar OS como COMPLETED, verificar se deve iniciar RCA
   */
  async checkForRCA(serviceOrderId: string): Promise<void> {
    const serviceOrder = await this.prisma.serviceOrder.findUnique({
      where: { id: serviceOrderId },
      include: { createdServiceOrders: true }
    });

    // Verificar se é reincidência
    const previousCount = await this.prisma.serviceOrder.count({
      where: {
        clientId: serviceOrder.clientId,
        serviceTypeId: serviceOrder.serviceTypeId,
        reopenedCount: { gt: 0 }
      }
    });

    if (previousCount >= 2) {
      // Criar RCA automática
      await this.createAutomaticRCA(serviceOrderId, 'REINCIDÊNCIA');
    }
  }

  /**
   * Ao reabrir OS (REOPENED), iniciar RCA
   */
  async onServiceOrderReopened(serviceOrderId: string): Promise<void> {
    const failure = await this.prisma.failureHistory.findUnique({
      where: { serviceOrderId }
    });

    if (failure) {
      failure.reopenCount++;
      
      if (failure.reopenCount >= 2) {
        await this.createAutomaticRCA(
          serviceOrderId,
          `REINCIDÊNCIA #${failure.reopenCount}`
        );
      }
    }
  }

  /**
   * Criar RCA automática com recomendação de método
   */
  private async createAutomaticRCA(
    serviceOrderId: string,
    reason: string
  ): Promise<RCASession> {
    // Buscar dados da falha
    const failure = await this.prisma.failureHistory.findUnique({
      where: { serviceOrderId }
    });

    // Recomendar método baseado na complexidade
    let recommendedMethod: RcaMethod;
    
    if (failure.previousOccurrences >= 3) {
      recommendedMethod = 'ISHIKAWA';  // Falha recorrente, necessita análise profunda
    } else {
      recommendedMethod = 'FIVE_WHYS';  // Falha simples, rápida análise
    }

    // Criar sessão RCA
    return this.prisma.rcaSession.create({
      data: {
        failureHistoryId: failure.id,
        method: recommendedMethod,
        status: 'OPEN',
        initiatedBy: 'SYSTEM',
        rootCause: `Auto-identificado: ${reason}`,
        preventiveAction: 'Aguardando investigação detalhada',
        correctiveAction: 'Aguardando investigação detalhada',
        analysis: {
          autoInitiated: true,
          reason,
          previousOccurrences: failure.previousOccurrences,
          recommendedMethod
        }
      }
    });
  }
}
```

---

## 📊 MÉTRICAS DE EFETIVIDADE DA RCA

### KPIs para Acompanhamento

```
1. TAXA DE REINCIDÊNCIA PÓS-RCA
   = (OS reabertas após RCA / Total de RCA completadas) × 100
   Meta: < 10% (vs baseline de 20%)

2. TEMPO PARA REINCIDÊNCIA
   = Dias entre conclusão da RCA e reincidência
   Meta: > 90 dias

3. ECONOMIA REALIZADA
   = Custos evitados por RCA implementada
   Meta: Média R$ 10.000/RCA

4. TAXA DE IMPLEMENTAÇÃO DE AÇÕES
   = (Ações implementadas / Ações recomendadas) × 100
   Meta: > 80%

5. VELOCIDADE DE RCA
   = Dias entre abertura e conclusão
   Meta: 5 dias (CRITICAL), 10 dias (HIGH), 15 dias (MEDIUM)

6. ENVOLVIMENTO DE EQUIPE
   = Número de pessoas envolvidas na RCA
   Meta: > 3 pessoas (enriquece análise)

7. CRIAÇÃO DE CONHECIMENTO
   = RCAs documentadas em base de conhecimento
   Meta: 100% das RCA completadas
```

---

## ✅ CHECKLIST IMPLEMENTAÇÃO RCA

- [ ] Criar schema FailureHistory + RCASession
- [ ] Implementar ReliabilityAnalysisService
- [ ] Criar FiveWhysService
- [ ] Criar IshikawaService
- [ ] Criar FaultTreeService
- [ ] Integração com ServiceOrder (auto-RCA)
- [ ] Dashboard de RCA (status, métricas)
- [ ] Notificações de RCA atrasadas
- [ ] Base de conhecimento de RCA
- [ ] Treinamento de equipe em RCA
- [ ] Definir critério de auto-disparo de RCA
- [ ] Relatório mensal de efetividade

---

**Data:** 04/06/2026  
**Versão:** 1.0  
**Status:** 📋 Guia Técnico Completo
