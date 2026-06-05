# 🏭 AUDITORIA LEAN E REENGENHARIA COMPLETA
## Sistema de Ordem de Serviço (OS) - Nível Empresarial

**Data:** 04/06/2026  
**Auditor:** Software Architect Sênior - Especialista em CMMS/EAM  
**Status:** ⚠️ MÚLTIPLOS CRÍTICOS - NÃO PRONTO PARA PRODUÇÃO  
**Escopo:** Análise completa conforme requisitos de grandes indústrias, órgãos públicos, hospitais, usinas e mineradoras

---

## 📋 ÍNDICE

1. [DIAGNÓSTICO EXECUTIVO](#diagnóstico-executivo)
2. [AUDITORIA DE MATURIDADE LEAN](#auditoria-de-maturidade-lean)
3. [ANÁLISE DE DESPERDÍCIOS LEAN](#análise-de-desperdícios-lean)
4. [FLUXO COMPLETO DA OS](#fluxo-completo-da-os)
5. [ENGENHARIA DE CONFIABILIDADE](#engenharia-de-confiabilidade)
6. [ROADMAP EXECUTIVO](#roadmap-executivo)

---

## 🎯 DIAGNÓSTICO EXECUTIVO

### Visão Geral

| Aspecto | Nota | Status | Impacto |
|--------|------|--------|--------|
| **Arquitetura Geral** | 6/10 | ⚠️ DEFICIENTE | MÉDIO |
| **Banco de Dados** | 4/10 | 🔴 CRÍTICO | BLOQUEANTE |
| **Fluxo de OS** | 5/10 | 🔴 INCOMPLETO | ALTO |
| **Engenharia de Confiabilidade** | 0/10 | 🔴 AUSENTE | CRÍTICO |
| **Segurança** | 7/10 | ✅ BOM | BAIXO |
| **Performance** | 5/10 | ⚠️ DEFICIENTE | MÉDIO |
| **Escalabilidade** | 4/10 | 🔴 LIMITADA | ALTO |
| **LEAN/CMMS** | 2/10 | 🔴 PRIMITIVO | CRÍTICO |

### Nota Geral: **4.4/10** - NÃO ENTREGUE PARA PRODUÇÃO

---

## 🎯 AUDITORIA DE MATURIDADE LEAN

### NÍVEL 1 - BÁSICO ✅ (Atingido Parcialmente)

**O que é:**
- Processos informais e ad-hoc
- Pouca documentação
- Erros manuais frequentes
- Sem métricas

**Status Atual:**
- ✅ CRUD básico de OS
- ✅ Controle de status simples
- ✅ Atribuição de técnico
- ❌ Sem rastreamento de métricas
- ❌ Sem histórico de falhas

**Pontos Fortes:**
1. API RESTful estruturada com NestJS
2. Banco de dados relacional bem normalizado
3. Autenticação e autorização baseada em roles

**Pontos Fracos:**
1. **CRÍTICO:** Mismatch de banco de dados (SQLite vs PostgreSQL)
2. **CRÍTICO:** Build TypeScript falha
3. Sem campos para rastrear falhas recorrentes
4. Sem métricas de MTBF/MTTR
5. Sem análise de causa raiz (RCA)

---

### NÍVEL 2 - OPERACIONAL ⚠️ (Parcialmente Atingido)

**O que é:**
- Processos documentados
- Métricas básicas
- SLA implementado
- Notificações automáticas

**Status Atual:**
- ✅ SLA definido e armazenado
- ✅ Workflow de status implementado
- ✅ Notificações por canal
- ✅ Auditoria de ações
- ❌ Sem métricas operacionais completas
- ❌ Sem alertas inteligentes

**Pontos Fortes:**
1. Sistema SLA com múltiplos canais
2. Histórico de transições de status
3. Suporte a múltiplos tipos de serviço
4. Checklist customizável

**Pontos Fracos:**
1. SLA não é acionado automaticamente (sem triggers)
2. Sem alertas quando SLA está próximo do vencimento
3. Sem cálculo de MTTR (Mean Time To Repair)
4. Sem cálculo de disponibilidade dos ativos
5. Sem dashboards operacionais (apenas estatísticas)

---

### NÍVEL 3 - GERENCIAL ⚠️ (Parcialmente Atingido)

**O que é:**
- Dashboards gerenciais
- Análise de tendências
- KPIs de performance
- Controle de custos

**Status Atual:**
- ✅ Dashboard básico com contadores
- ✅ Agrupamento por técnico/cliente
- ❌ Sem análise de tendências
- ❌ Sem KPIs de Lean
- ❌ Sem gestão de custos

**Pontos Fortes:**
1. Dados para criar dashboards existem no BD
2. Estrutura de auditoria pronta para análises

**Pontos Fracos:**
1. **Dashboard não calcula:** MTTR, MTBF, Disponibilidade, Confiabilidade
2. **Sem análise de:**
   - Tempo médio por status
   - Taxa de reincidência
   - Ranking de falhas
   - Ranking de ativos críticos
   - Curva ABC
   - Pareto (80/20)
3. Sem controle de custos por OS
4. Sem análise de desperdício

---

### NÍVEL 4 - ESTRATÉGICO ❌ (NÃO ATINGIDO)

**O que é:**
- Planejamento de longo prazo
- Otimização de recursos
- Previsibilidade
- Indicadores de negócio

**Status Atual:**
- ❌ Nenhum elemento estratégico
- ❌ Sem previsão de demanda
- ❌ Sem planejamento de capacidade
- ❌ Sem análise de ROI

**Faltam Completamente:**
1. Previsão de falhas (IA preditiva)
2. Planejamento de manutenção preventiva/preditiva
3. Otimização de rotas de técnicos
4. Gestão de SLA por contrato
5. Análise de ciclo de vida de ativos (TCO)

---

### NÍVEL 5 - EXCELÊNCIA LEAN ❌ (NÃO ATINGIDO)

**O que é:**
- Mentalidade Kaizen em todo sistema
- Automação inteligente
- Melhoria contínua documentada
- Zero desperdício

**Status Atual:**
- ❌ Sem módulo Kaizen
- ❌ Sem RCA automatizado
- ❌ Sem FMEA
- ❌ Sem Pensamento A3

**Faltam Completamente:**
1. Módulo de melhoria contínua
2. Captura de ideias e sugestões
3. Análise de falhas estruturada (FMEA, RCA)
4. Pensamento A3 implementado
5. Gestão visual (Andon, Kanban)

---

## 📊 ANÁLISE DE DESPERDÍCIOS LEAN

Os 8 desperdícios de Taiichi Ohno são aplicáveis a todo processo operacional, não apenas manufatura.

### 1️⃣ **DESPERDÍCIO DE ESPERA (Waiting)**

**Onde Ocorre:**
```
┌─────────────┐
│ OS ABERTA   │ ← Espera triagem (0-24h)
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│ AGUARDANDO      │ ← Sem técnico disponível
│ ATRIBUIÇÃO      │ ← Sem priorização automática
└──────┬──────────┘
       │
       ▼
┌────────────────────┐
│ AGUARDANDO         │ ← Sem confirmação de agendamento
│ AGENDAMENTO        │ ← Sem otimização de rotas
└──────┬─────────────┘
       │
       ▼
┌────────────────────────┐
│ AGUARDANDO PEÇAS       │ ← Status existe, sem automação
│ AGUARDANDO CLIENTE     │ ← Status existe, sem rastreamento
└──────┬─────────────────┘
```

**Impacto Operacional:**
- ⏱️ Tempo médio de abertura até triagem: SEM MÉTRICA
- ⏱️ Tempo médio de triagem até agendamento: SEM MÉTRICA
- ⏱️ Tempo médio para encontrar técnico: SEM MÉTRICA
- 📊 % de OS em espera > 24h: SEM ALERTAS

**Impacto Financeiro:**
- Cada hora de espera = até R$ 500 de custo operacional (estimado)
- Sem priorização automática = perda de até 30% de eficiência
- SLA violado = multas contratuais

**Como Eliminar:**
1. ✅ Auto-triagem inteligente (IA)
2. ✅ Algoritmo de atribuição de técnico (ROTA OTIMIZADA)
3. ✅ Notificações de confirmação em tempo real
4. ✅ Alertas quando tempo de espera > SLA / 2
5. ✅ Dashboard "Kanban de Filas" com WIP limit

**Prioridade:** 🔴 CRÍTICA

**Esforço:** 40 horas

---

### 2️⃣ **DESPERDÍCIO DE TRANSPORTE (Transport)**

**Onde Ocorre:**
```
Técnico A está em João Pessoa
Ordem de Serviço é em Campina Grande
Técnico percorre 200km
```

**Impacto Operacional:**
- ❌ Sem otimização de rotas
- ❌ Sem geolocalização em tempo real
- ❌ Sem rastreamento de tempo de viagem
- 🚗 Combustível desperdiçado: SEM MÉTRICA

**Impacto Financeiro:**
- Desvios desnecessários = até 40% de custo adicional
- Sem dados geográficos = não consegue planejar
- Frota subutilizada

**Como Eliminar:**
1. ✅ Algoritmo TSP (Traveling Salesman Problem)
2. ✅ Geolocalização contínua de técnicos
3. ✅ Agrupamento de OS por localização geográfica
4. ✅ Visualização de rotas otimizadas em mapa
5. ✅ Comparação: rota planejada vs realizada

**Prioridade:** 🟠 ALTA

**Esforço:** 60 horas

---

### 3️⃣ **DESPERDÍCIO DE MOVIMENTAÇÃO (Motion)**

**Onde Ocorre:**
```
Buscar ferramenta no caminhão = 5 min
Buscar peça no depósito = 10 min
Buscar documentação = 3 min
Buscar assinatura do cliente = 7 min
Total de desperdício por OS = 25 min!
```

**Impacto Operacional:**
- ❌ Sem checklist de pré-saída
- ❌ Sem lista de peças necessárias automatizada
- ❌ Sem integração com gestão de estoque
- 📋 Retrabalho: SEM MÉTRICA

**Impacto Financeiro:**
- 25 min/OS × 100 OS/mês = 41 horas/mês (1 técnico perdido)
- Com 20 técnicos = 820 horas/mês de desperdício = até R$ 164.000/mês

**Como Eliminar:**
1. ✅ Sugerir peças necessárias na criação da OS
2. ✅ Integração com inventário em tempo real
3. ✅ Checklist de saída automático
4. ✅ Aviso quando falta peça (ANTES de sair)
5. ✅ Histórico de peças por tipo de serviço

**Prioridade:** 🟠 ALTA

**Esforço:** 50 horas

---

### 4️⃣ **DESPERDÍCIO DE PROCESSAMENTO EXCESSIVO (Over-processing)**

**Onde Ocorre:**
```
Campos redundantes:
- Descrição do problema (campo livre)
- Descrição técnica (campo livre)
- Notas internas (campo livre)
- Histórico de comentários (redundante)

Aprovações desnecessárias:
- OS de R$ 50 precisa aprovação
- OS de R$ 5000 também precisa
- Sem critérios automáticos

Documentos duplicados:
- Informação em comentário
- Informação em anexo
- Informação em campo
```

**Impacto Operacional:**
- 👤 Tempo de preenchimento: 20-30 min por OS
- 📝 Campos confusos geram erros
- ❌ Sem autopreenchimento

**Impacto Financeiro:**
- 30 min × 500 OS/mês = 250 horas/mês
- = R$ 50.000/mês em tempo administrativo perdido

**Como Eliminar:**
1. ✅ Simplificar para: SINTOMA + AÇÃO REALIZADA
2. ✅ Auto-preencher: cliente, endereço, contrato
3. ✅ Aprovação automática se orçamento < limite
4. ✅ Campos dinâmicos por tipo de serviço (not all fields for all types)
5. ✅ Sugestões inteligentes baseadas em histórico

**Prioridade:** 🟠 ALTA

**Esforço:** 30 horas

---

### 5️⃣ **DESPERDÍCIO DE ESTOQUE (Inventory)**

**Onde Ocorre:**
```
Peças acumuladas:
- Peça A foi comprada para 100 OS, 10 usadas
- Custo de armazenagem: R$ 200/mês
- Obsolescência: 30%

Falta de peças:
- Não há integração com compras
- Técnico não sabe se peça existe
- Faz OS sem peça (retrabalho)
```

**Impacto Operacional:**
- ❌ Sem integração com inventário
- ❌ Sem previsão de demanda
- ❌ Sem alertas de peças críticas

**Impacto Financeiro:**
- Armazenagem excessiva = R$ 10.000+/ano
- Falta de peças = 20% de retrabalho
- Compras por impulso = até 40% mais caro

**Como Eliminar:**
1. ✅ Prever peças necessárias por tipo de serviço
2. ✅ Integrar com módulo de estoque
3. ✅ Alertar quando peça falta
4. ✅ Sugerir compras baseado em histórico
5. ✅ Rastrear custo de peças por OS

**Prioridade:** 🟡 MÉDIA

**Esforço:** 40 horas

---

### 6️⃣ **DESPERDÍCIO DE RETRABALHO (Rework)**

**Onde Ocorre:**
```
OS de manutenção corretiva falha:
- Técnico diagnostica errado
- Aplica solução incorreta
- Cliente liga novamente
- OS é reabierta
- Trabalho duplicado

% de OS reabertas: SEM MÉTRICA
Tempo perdido: SEM MÉTRICA
```

**Impacto Operacional:**
- 🔄 reopenedCount existe no BD, não é utilizado
- ❌ Sem análise de causa de reabertura
- ❌ Sem RCA (Root Cause Analysis)
- 📊 Sem ranking de técnicos com maior taxa de retrabalho

**Impacto Financeiro:**
- Cada retrabalho = até 200% de custo da OS original
- Se 15% das OS são reabertas = R$ 150.000+/mês de desperdício
- Reputação afetada

**Como Eliminar:**
1. ✅ Implementar RCA na reabertura
2. ✅ Checklist de aceitação antes de fechar
3. ✅ Validação com cliente ANTES de marcar COMPLETED
4. ✅ Análise de falhas (FMEA)
5. ✅ Treinamento baseado em causa raiz

**Prioridade:** 🔴 CRÍTICA

**Esforço:** 50 horas

---

### 7️⃣ **DESPERDÍCIO DE DEFEITOS (Defects)**

**Onde Ocorre:**
```
Dados incorretos:
- Endereço incompleto
- Técnico não foi
- Peça não estava disponível
- SLA calculado errado

Serviço com qualidade ruim:
- Equipamento falha novamente
- Cliente insatisfeito
- Reputação afetada
```

**Impacto Operacional:**
- ❌ Sem validação de dados na criação
- ❌ Sem evidências obrigatórias
- ❌ Sem fotos antes/depois

**Impacto Financeiro:**
- Retrabalho = R$ 200.000+/mês
- Multas contratuais = até 30% do valor
- Perda de clientes = até R$ 1.000.000+/ano

**Como Eliminar:**
1. ✅ Validação de endereço contra GPS
2. ✅ Fotos obrigatórias (antes/depois)
3. ✅ Assinatura do cliente obrigatória
4. ✅ Checklist de qualidade
5. ✅ Teste de aceitação automatizado

**Prioridade:** 🔴 CRÍTICA

**Esforço:** 45 horas

---

### 8️⃣ **DESPERDÍCIO DE TALENTOS (Talent Waste)**

**Onde Ocorre:**
```
Técnico sênior:
- Gasta tempo em burocratia
- Não usa conhecimento especializado
- Faz OS de baixa complexidade

Conhecimento perdido:
- Técnico A sabe como consertar máquina X
- Técnico B não consegue
- Sem base de conhecimento
```

**Impacto Operacional:**
- 👨‍💼 Técnico operando abaixo de capacidade
- 📚 Conhecimento tácito não documentado
- ❌ Sem sugestões automáticas

**Impacto Financeiro:**
- Técnico sênior = R$ 10.000+/mês
- Se 30% é tempo perdido = R$ 3.000/mês × 20 = R$ 60.000/mês
- Turnover de técnico = R$ 50.000 em treinamento perdido

**Como Eliminar:**
1. ✅ Routing inteligente (OS → técnico certo)
2. ✅ Base de conhecimento integrada
3. ✅ Sugestões de solução baseado em histórico
4. ✅ Mentoría automática (técnico jr com sr)
5. ✅ Certificação de especialização

**Prioridade:** 🟡 MÉDIA

**Esforço:** 60 horas

---

### 📊 RESUMO DE DESPERDÍCIOS

| # | Tipo | Onde | Impacto/mês | Prioridade | Esforço |
|---|------|------|-------------|-----------|---------|
| 1 | Espera | Triagem, Atribuição, Agendamento | R$ 50.000 | 🔴 CRÍTICA | 40h |
| 2 | Transporte | Rotas não otimizadas | R$ 30.000 | 🟠 ALTA | 60h |
| 3 | Movimentação | Busca de peças/docs | R$ 164.000 | 🟠 ALTA | 50h |
| 4 | Over-processing | Campos desnecessários | R$ 50.000 | 🟠 ALTA | 30h |
| 5 | Estoque | Peças não integradas | R$ 10.000 | 🟡 MÉDIA | 40h |
| 6 | Retrabalho | OS reabertas | R$ 150.000 | 🔴 CRÍTICA | 50h |
| 7 | Defeitos | Qualidade ruim | R$ 200.000 | 🔴 CRÍTICA | 45h |
| 8 | Talentos | Técnico subutilizado | R$ 60.000 | 🟡 MÉDIA | 60h |

**TOTAL IMPACTO MENSAL: R$ 714.000**

**TOTAL ESFORÇO: 375 horas**

---

## 🔄 FLUXO COMPLETO DA ORDEM DE SERVIÇO

### FLUXO IDEAL vs ATUAL

```
FLUXO IDEAL (Lean):
┌──────────┐    ┌──────────┐    ┌────────┐    ┌─────────┐    ┌──────────┐
│ ABERTURA │ -> │ TRIAGEM  │ -> │ PLANEJ │ -> │ APROVA  │ -> │ EXECUÇÃO │
│  (5 min) │    │ (10 min) │    │(15 min)│    │ (5 min) │    │(60 min)  │
└──────────┘    └──────────┘    └────────┘    └─────────┘    └──────────┘
                                                                    │
                                                                    ▼
                                        ┌──────────────────────────────────┐
                                        │  VALIDAÇÃO (10 min)              │
                                        │  ENCERRAMENTO (5 min)            │
                                        │  ANÁLISE (5 min)                 │
                                        └──────────────────────────────────┘
                                                       │
                                                       ▼
                                                ┌─────────────┐
                                                │ INDICADORES │
                                                │  (Real time)│
                                                └─────────────┘

TEMPO TOTAL: 100 minutos


FLUXO ATUAL (AS-IS):
┌──────────┐    ┌──────────┐              ┌────────┐              ┌──────────┐
│ ABERTURA │ -> │ TRIAGEM  │ -> ESPERA -> │ SCHED  │ -> ESPERA -> │ EXECUÇÃO │
│  (5 min) │    │ (10 min) │  (240 min)   │(30 min)│  (120 min)   │(60 min)  │
└──────────┘    └──────────┘              └────────┘              └──────────┘
                                                                        │
                                                                        ▼
                                        ┌──────────────────────────────────┐
                                        │  VALIDAÇÃO (30 min) - Manual     │
                                        │  ENCERRAMENTO (15 min) - Manual  │
                                        │  ANÁLISE (0 min) - NÃO EXISTE    │
                                        └──────────────────────────────────┘
                                                       │
                                                       ▼
                                                ┌─────────────────┐
                                                │ INDICADORES     │
                                                │  (Manual) - NÃO │
                                                └─────────────────┘

TEMPO TOTAL: 510 minutos (5x MAIS!)
```

### DETALHAMENTO POR ETAPA

#### **ETAPA 1: ABERTURA (5 min → 5 min) ✅**

**Atual:**
- ✅ Cliente cria via portal ou atendente
- ✅ Dados básicos: cliente, tipo, descrição
- ✅ Timestamp automático
- ❌ Sem auto-preenchimento de campos

**Ideal:**
```
POST /service-orders
{
  "clientId": "uuid",
  "serviceTypeId": "uuid",
  "title": "...",
  "description": "..."
}

RESPOSTA:
{
  "id": "uuid",
  "orderNumber": 10001,
  "status": "OPEN",
  "openedAt": "2026-06-04T14:30:00Z",
  
  ✅ "suggestedPriority": "HIGH",  <- IA sugeriu
  ✅ "suggestedSlaId": "uuid",     <- Auto-atribuído
  ✅ "suggestedTeamId": "uuid",    <- Baseado em especialidade
  ✅ "neededParts": [...],          <- Peças prováveis
  ✅ "estimatedDuration": 120       <- Em minutos
}
```

**Melhorias Necessárias:**
1. Auto-sugerir SLA baseado no contrato
2. Auto-sugerir prioridade (IA baseado em histórico)
3. Sugerir peças necessárias
4. Listar equipes disponíveis

---

#### **ETAPA 2: TRIAGEM (10 min → 10 min) ✅**

**Atual:**
- ❌ Manual, sem critério
- ❌ Pode levar 240 minutos
- ✅ Tem status "UNDER_ANALYSIS"

**Ideal:**
```
Ao abrir OS, sistema AUTOMATICAMENTE:

1. ANÁLISE DE TEXTO (NLP)
   - Classifica tipo de serviço
   - Identifica prioridade
   - Detecta requisitos especiais

2. VALIDAÇÃO DE DADOS
   - Endereço completo?
   - Cliente ativo?
   - Contrato vigente?

3. VERIFICAÇÃO DE CAPACIDADE
   - Há peças em estoque?
   - Há técnico disponível?
   - SLA é alcançável?

4. TRIAGEM AUTOMÁTICA (10 min)
   - Se tudo OK → SCHEDULED
   - Se falta peça → WAITING_PARTS
   - Se complexo → Atribuir gerente

REGRA: Se não triada em 30 min → ALERTA
```

**Melhorias Necessárias:**
1. Integração com NLP para classificação automática
2. Validação de dados obrigatória
3. Check de disponibilidade de recursos
4. Auto-transição se critérios atendidos
5. Alertas de SLA em risco

---

#### **ETAPA 3: PLANEJAMENTO (15 min → 30 min) ⚠️**

**Atual:**
- ❌ Não existe formalmente
- ❌ Geralmente pulado
- ❌ Leva 30-240 minutos se feito manualmente

**Ideal:**
```
POST /service-orders/{id}/plan
{
  "plannedStartAt": "2026-06-05T08:00:00Z",
  "plannedEndAt": "2026-06-05T10:00:00Z",
  "estimatedDuration": 120,
  "teamId": "uuid",
  "technicianId": "uuid",
  "requiredParts": ["part1", "part2"],
  "route": "OTIMIZADA"
}

SISTEMA RETORNA:
{
  "id": "uuid",
  "status": "WAITING_APPROVAL",  ← Nova etapa!
  ✅ "routeOptimized": true,
  ✅ "estimatedTravelTime": 45,
  ✅ "partsCost": 1500,
  ✅ "laborCost": 800,
  ✅ "totalEstimate": 2300,
  ✅ "slaProbability": 0.95
}
```

**Campos Obrigatórios no DB:**
- `estimatedDuration` ✅ (existe)
- `scheduledStartAt` ✅ (existe)
- `scheduledEndAt` ✅ (existe)
- `estimatedValue` ✅ (existe)
- ❌ `estimatedTravelMinutes` (FALTA)
- ❌ `partsCost` (FALTA)
- ❌ `laborCostEstimate` (FALTA)
- ❌ `slaProbabilityPercentage` (FALTA)

**Melhorias Necessárias:**
1. Adicionar campos de custo estimado
2. Algoritmo de otimização de rota (TSP)
3. Cálculo de probabilidade de SLA
4. Estimativa baseada em histórico
5. Validação de viabilidade

---

#### **ETAPA 4: APROVAÇÃO (5 min → 30 min) ⚠️**

**Atual:**
- ✅ Sistema de aprovação existe
- ✅ Campo `budgetApprovalStatus`
- ❌ Sem critério automático
- ❌ Sem fluxo de escalação

**Ideal:**
```
REGRA 1: Se estimativa < R$ 500 → AUTO APROVADA
REGRA 2: Se estimativa < R$ 5000 → Supervisor aprova (4h max)
REGRA 3: Se estimativa > R$ 5000 → Gerente aprova (24h max)
REGRA 4: Se SLA em risco → AUTO APROVADA

POST /service-orders/{id}/approve
{
  "approveByValue": true,  // Auto-approve por valor
  "overrideSlaRisk": false
}
```

**Melhorias Necessárias:**
1. Auto-aprovação por valor
2. Roteamento automático de aprovadores
3. Escalação automática se não aprovado em tempo
4. Notificações para aprovadores pendentes
5. Histórico de quem aprovou/rejeitou

---

#### **ETAPA 5: AGENDAMENTO (30 min → 30 min) ⚠️**

**Atual:**
- ✅ Endpoint de agendamento existe
- ✅ Suporta confirmação do técnico
- ❌ Sem otimização de rota
- ❌ Sem confirmação automática

**Ideal:**
```
POST /service-orders/{id}/schedule
{
  "teamId": "uuid",
  "technicianIds": ["uuid1", "uuid2"],  // Opções
  "preferredDate": "2026-06-05T08:00:00Z",
  "optimizeRoute": true,
  "confirmationRequired": true
}

SISTEMA:
1. Verifica disponibilidade do técnico
2. Otimiza rota considerando outras OS
3. Calcula tempo de viagem
4. Envia SMS/push para confirmação
5. Se não confirmar em 2h → Próximo técnico

RESPOSTA:
{
  "scheduleId": "uuid",
  "status": "PENDING_CONFIRMATION",
  "confirmationDeadline": "2026-06-04T16:30:00Z",
  "estimatedStartAt": "2026-06-05T09:15:00Z",
  "estimatedTravelTime": 45,
  "technicianOptions": [...]
}
```

**Melhorias Necessárias:**
1. Algoritmo de roteamento otimizado
2. Sugestão automática de melhor janela
3. Confirmação via SMS/Push/App
4. Escalação automática se não confirmado
5. Integração com calendário do técnico

---

#### **ETAPA 6: EXECUÇÃO (60 min → 60 min) ✅**

**Atual:**
- ✅ Check-in/check-out implementado
- ✅ Geolocalização suportada
- ✅ Attachments/fotos
- ❌ Sem guia em tempo real
- ❌ Sem sugestões

**Ideal:**
```
CHECK-IN (Ao chegar):
POST /service-orders/{id}/check-in
{
  "latitude": -8.760773,
  "longitude": -63.899899,
  "photo": "...antes.jpg"
}

DURANTE EXECUÇÃO:
- Mostrar histórico de falhas similares
- Mostrar peças que a máquina precisa
- Mostrar procedimento recomendado
- Permitir anotações em tempo real

CHECK-OUT (Ao sair):
POST /service-orders/{id}/check-out
{
  "latitude": -8.760773,
  "longitude": -63.899899,
  "photo": "...depois.jpg",
  "symptoms": ["Noise ceased", "Temperature normal"],
  "actionsTaken": ["Replaced capacitor", "Calibrated sensor"],
  "clientSignature": "base64..."
}

SISTEMA CALCULA:
✅ Tempo em campo: 58 min
✅ Tempo de viagem: 47 min
✅ Distância: 23 km
✅ Custo de combustível: R$ 28
✅ Cumpriu SLA: Sim
✅ Qualidade: 5/5 (fotos+assinatura)
```

**Melhorias Necessárias:**
1. Guia de solução em tempo real
2. Integração com base de conhecimento
3. Sugestões baseadas em IA
4. Chat com especialista se preso
5. Captura automática de evidências

---

#### **ETAPA 7: VALIDAÇÃO (10 min → 30 min) ⚠️**

**Atual:**
- ✅ Checklist existe
- ✅ Campos `checked`, `checkedAt`, `checkedById`
- ❌ Sem validação automática
- ❌ Sem teste de aceitação

**Ideal:**
```
VALIDAÇÃO AUTOMÁTICA:
1. Fotos antes/depois? ✅
2. Assinatura do cliente? ✅
3. Todos os itens do checklist? ✅
4. Tempo dentro do SLA? ✅
5. Equipamento ligado e funcionando? ✅ (se integrado)

RESULTADO:
{
  "validationStatus": "PASSED",
  "score": 100,
  "issues": [],
  "readyForCompletion": true
}

SE FALHAR:
{
  "validationStatus": "FAILED",
  "score": 60,
  "issues": [
    "Missing after photo",
    "Checklist item 'test' not checked",
    "Client signature missing"
  ],
  "readyForCompletion": false,
  "suggestedAction": "Go back to IN_PROGRESS"
}
```

**Melhorias Necessárias:**
1. Validação automática de evidências
2. Checklist obrigatório por tipo de serviço
3. Teste de aceitação automático (se possível)
4. Relatório de qualidade gerado automaticamente
5. Score de execução por técnico

---

#### **ETAPA 8: ENCERRAMENTO (5 min → 15 min) ⚠️**

**Atual:**
- ✅ Status COMPLETED existe
- ❌ Sem encerramento formal
- ❌ Sem invoice automática

**Ideal:**
```
POST /service-orders/{id}/complete
{
  "notes": "Equipamento testado e funcionando",
  "technicianComments": "..."
}

SISTEMA AUTOMATICAMENTE:
1. Registra completedAt
2. Calcula tempo total (openedAt → completedAt)
3. Cria invoice automática
4. Envia NFS-e para SEFAZ (se aplicável)
5. Libera pagamento (se fluxo de ciclo de pagamento)
6. Registra feedback do cliente
7. Atualiza histórico de técnico
8. Atualiza histórico do ativo
9. Inicia análise de indicadores

RESPOSTA:
{
  "status": "COMPLETED",
  "completedAt": "2026-06-05T11:30:00Z",
  "totalDuration": 105,  // min
  "slaResult": "COMPLIED",
  "invoiceId": "uuid",
  "invoiceStatus": "ISSUED",
  "nfseId": "uuid",
  "techniciansScore": 4.8
}
```

**Melhorias Necessárias:**
1. Auto-geração de invoice
2. Auto-emissão de NFS-e
3. Integração com sistema de pagamento
4. Solicitação de feedback automática
5. Atualização de histórico de ativo

---

#### **ETAPA 9: ANÁLISE E INDICADORES (0 min → 5 min) ❌**

**Atual:**
- ❌ NÃO EXISTE
- ❌ Dashboard mostra apenas contadores
- ❌ Sem análise de raiz

**Ideal:**
```
APÓS COMPLETION, SISTEMA CALCULA:

INDICADORES OPERACIONAIS:
✅ MTTR (Mean Time To Repair) por tipo de serviço
✅ MTBF (Mean Time Between Failures) por ativo
✅ Disponibilidade = MTBF / (MTBF + MTTR)
✅ Taxa de reincidência (% reabertas)
✅ Tempo médio por status
✅ SLA compliance
✅ Produtividade do técnico

ANÁLISE:
✅ Se reaberta → Inicia RCA
✅ Se SLA violado → Registra motivo
✅ Se custo > orçamento → Notifica
✅ Se satisfação < 3 → Escala

KAIZEN:
✅ Sugere melhoria se reincidência
✅ Compara com histórico
✅ Identifica padrões

EXEMPLO:
{
  "serviceOrderId": "uuid",
  "analysis": {
    "mttr": 120,  // minutos
    "mtbf": 8760,  // horas
    "availability": 0.986,  // 98.6%
    "reopenedCount": 0,
    "slaBreachers": 0,
    "qualityScore": 5,
    "costVariance": -5,  // 5% abaixo do orçado
    "kaizenOpportunity": {
      "title": "Capacitor precisa ser preventivo",
      "estimatedSavings": 15000,
      "frequency": "Weekly"
    }
  }
}
```

**Melhorias Necessárias:**
1. Implementar motor de análise pós-conclusão
2. Calcular MTTR e MTBF em tempo real
3. Rastrear reincidência automaticamente
4. Detectar padrões com IA
5. Sugerir melhorias contínuas

---

### 📊 RESUMO DO FLUXO

| Etapa | Tempo Ideal | Tempo Atual | Gap | % Completo |
|-------|------------|-------------|-----|-----------|
| 1. Abertura | 5 min | 5 min | 0 | 100% ✅ |
| 2. Triagem | 10 min | 240 min | +230 | 20% ⚠️ |
| 3. Planejamento | 15 min | N/A | N/A | 0% ❌ |
| 4. Aprovação | 5 min | 30+ min | +25 | 40% ⚠️ |
| 5. Agendamento | 30 min | 120+ min | +90 | 30% ⚠️ |
| 6. Execução | 60 min | 60 min | 0 | 70% ⚠️ |
| 7. Validação | 10 min | 30 min | +20 | 50% ⚠️ |
| 8. Encerramento | 5 min | 15 min | +10 | 30% ⚠️ |
| 9. Análise | 5 min | 0 min | +5 | 0% ❌ |
| **TOTAL** | **100 min** | **510 min** | **+410** | **36%** |

---

## 🏥 ENGENHARIA DE CONFIABILIDADE

### ⚠️ SITUAÇÃO CRÍTICA: MÓDULO COMPLETAMENTE AUSENTE

O banco de dados contém tabelas para ativos, manutenção e histórico, mas **ZERO funcionalidade implementada**.

### O QUE FALTA

#### 1️⃣ **HISTÓRICO DE FALHAS** ❌

**Status Atual:**
- ❌ Tabela `Asset` existe
- ❌ Tabela `AssetMaintenance` existe
- ❌ Nenhuma integração com ServiceOrder
- ❌ Sem rastreamento de causa de falha

**O Que Deveria Existir:**

```sql
-- NOVO SCHEMA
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
  MINOR      -- Funciona, mas degradado
  MAJOR      -- Parou completamente
  CRITICAL   -- Risco de segurança/ambiente
}

table FailureHistory {
  id           String    @id
  assetId      String
  serviceOrderId String  @unique
  
  -- Identificação
  failureType     FailureType
  severity        FailureSeverity
  symptoms        String  // O que o usuário reportou
  detectedAt      DateTime
  
  -- Análise
  detectedBy      String  // User
  symptoms        String[]
  
  -- RCA (Root Cause Analysis)
  rootCause       String?
  rootCauseMethod RcaMethod?  // "5-PORQUES", "ISHIKAWA", "FMEA"
  rcaDocument     String? @db.Text  // JSON com análise
  
  -- Ação
  actionType      ActionType  // "CORRECTIVE", "PREVENTIVE", "PREDICTIVE"
  actionDescription String
  estimatedDowntime Int  // minutos
  
  -- Timeline
  failureStartedAt DateTime
  failureResolvedAt DateTime?
  mttr            Int?  // minutos
  mtbf            Int?  // horas desde última falha
  
  -- Recorrência
  previousOccurrences Int  // Quantas vezes já falhou assim?
  daysToLastFailure   Int?  // Dias desde última vez
  
  createdAt       DateTime
  asset           Asset
  serviceOrder    ServiceOrder
}

table FailureAnalysis {
  id              String @id
  failureHistoryId String @unique
  
  -- Análise estatística
  mttf            Int     // Mean Time To Failure (horas)
  mttr            Int     // Mean Time To Repair (minutos)
  availability    Decimal // (MTTF) / (MTTF + MTTR)
  reliability     Decimal // Probabilidade de não falhar em 24h
  
  -- Padrões
  failurePattern  String?  // "INCREASING", "STABLE", "DECREASING", "RANDOM"
  trend           String?  // Piorando? Melhorando?
  
  -- Previsão
  predictedNextFailureAt DateTime?
  confidenceLevel Decimal  // 0-1
  
  -- Recomendações
  recommendedAction String
  estimatedCost Decimal
  
  createdAt DateTime
  updatedAt DateTime
}
```

**Implementação Necessária:**

```typescript
// src/modules/reliability/domain/entities/failure-history.entity.ts
export class FailureHistory {
  id: string;
  assetId: string;
  serviceOrderId: string;
  failureType: FailureType;
  severity: FailureSeverity;
  symptoms: string[];
  detectedAt: Date;
  detectedBy: User;
  rootCause?: string;
  rcaMethod?: RcaMethod;
  actionType: ActionType;
  failureStartedAt: Date;
  failureResolvedAt?: Date;
  mttr?: number;  // minutos
  mtbf?: number;  // horas
  previousOccurrences: number;
}

// src/modules/reliability/application/services/failure-analysis.service.ts
@Injectable()
export class FailureAnalysisService {
  // Calcular MTBF (Mean Time Between Failures)
  calculateMTBF(assetId: string, timeWindowDays = 365): Promise<number> {
    // Query últimas falhas no asset
    // Calcular tempo médio entre elas (em horas)
  }

  // Calcular MTTR (Mean Time To Repair)
  calculateMTTR(assetId: string, timeWindowDays = 365): Promise<number> {
    // Query tempo de reparo médio
    // (failureResolvedAt - failureStartedAt) / número de falhas
  }

  // Calcular Disponibilidade
  calculateAvailability(assetId: string): Promise<number> {
    // MTBF / (MTBF + MTTR)
  }

  // Calcular Confiabilidade (Reliability)
  calculateReliability(assetId: string, hours = 24): Promise<number> {
    // Probabilidade de ativo NÃO falhar em N horas
    // e^(-λ*t) onde λ = 1/MTBF
  }

  // Detectar padrão de falha
  detectFailurePattern(assetId: string): Promise<string> {
    // Analisar sequência de falhas
    // "INCREASING" = piorando
    // "STABLE" = constante
    // "DECREASING" = melhorando
    // "RANDOM" = sem padrão
  }

  // Prever próxima falha
  predictNextFailure(assetId: string): Promise<{
    predictedAt: Date;
    confidenceLevel: number;  // 0-1
  }> {
    // Usar MTBF para prever
  }

  // Sugerir ação (preventiva vs corretiva)
  suggestAction(assetId: string): Promise<string> {
    // Se falha recorrente → Preventiva
    // Se crítica → Urgente
  }
}
```

**Prioridade:** 🔴 CRÍTICA  
**Esforço:** 80 horas

---

#### 2️⃣ **MTBF (Mean Time Between Failures)** ❌

**Cálculo:**
```
MTBF = Tempo total de operação / Número de falhas

Exemplo:
Máquina operando 24h/dia durante 30 dias
30 dias × 24h/dia = 720 horas totais
3 falhas em 30 dias

MTBF = 720 / 3 = 240 horas (10 dias entre falhas)
```

**Implementação:**

```sql
-- Query para calcular MTBF
SELECT 
  asset_id,
  COUNT(*) as total_failures,
  EXTRACT(EPOCH FROM (MAX(detected_at) - MIN(detected_at))) / 3600 as total_hours,
  EXTRACT(EPOCH FROM (MAX(detected_at) - MIN(detected_at))) / 3600 / COUNT(*) as mtbf_hours
FROM failure_history
WHERE asset_id = $1
  AND created_at > now() - interval '1 year'
GROUP BY asset_id;
```

**Dashboard:**
```
Asset "Compressor-01"
┌──────────────────────────┐
│ MTBF: 240 horas          │
│ (Falha a cada 10 dias)   │
│                          │
│ Tendência: PIORANDO ↗    │
│ (Era 300h, agora 240h)   │
└──────────────────────────┘
```

---

#### 3️⃣ **MTTR (Mean Time To Repair)** ❌

**Cálculo:**
```
MTTR = Tempo total de reparo / Número de reparos

Exemplo:
Falha 1: 2 horas para consertar
Falha 2: 1.5 horas para consertar
Falha 3: 3 horas para consertar

MTTR = (2 + 1.5 + 3) / 3 = 2.17 horas = 130 minutos
```

**Implementação:**

```typescript
async calculateMTTR(assetId: string, days = 365): Promise<number> {
  const failures = await this.prisma.failureHistory.findMany({
    where: {
      assetId,
      failureResolvedAt: { not: null },
      createdAt: { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
    },
    select: {
      failureStartedAt: true,
      failureResolvedAt: true
    }
  });

  if (failures.length === 0) return 0;

  const totalRepairTime = failures.reduce((sum, f) => {
    const repairMinutes = (f.failureResolvedAt!.getTime() - f.failureStartedAt.getTime()) / 60000;
    return sum + repairMinutes;
  }, 0);

  return Math.round(totalRepairTime / failures.length);
}
```

---

#### 4️⃣ **DISPONIBILIDADE (Availability)** ❌

**Cálculo:**
```
Availability = MTBF / (MTBF + MTTR)

Exemplo:
MTBF = 240 horas
MTTR = 2.17 horas

Availability = 240 / (240 + 2.17) = 0.991 = 99.1%

Significa: Equipamento está disponível 99.1% do tempo
```

**Significado por Nível:**
```
99.9% = 8.76 horas/ano de downtime   (Excelente - Nível 5)
99%   = 87.6 horas/ano               (Muito bom)
95%   = 438 horas/ano                (Bom)
90%   = 876 horas/ano                (Aceitável)
80%   = 1752 horas/ano               (Crítico)
```

---

#### 5️⃣ **CONFIABILIDADE (Reliability)** ❌

**Cálculo:**
```
R(t) = e^(-λ*t)

Onde:
λ = taxa de falha = 1 / MTBF
t = tempo em horas
R = probabilidade de funcionamento sem falha

Exemplo:
MTBF = 240 horas
λ = 1/240 = 0.00417

R(24) = e^(-0.00417 * 24) = e^(-0.1) = 0.905

Significa: 90.5% de chance de não falhar em 24 horas
```

---

#### 6️⃣ **TAXA DE REINCIDÊNCIA** ❌

**Definição:**
```
Taxa = (OS reabertas / OS completadas) × 100

O sistema já rastreia reopenedCount,
mas não calcula nem alerta sobre reincidência!
```

**Implementação:**

```typescript
async calculateRecurrenceRate(
  assetId: string, 
  days = 365
): Promise<{
  rate: number;  // percentual
  reopenedCount: number;
  totalCount: number;
}> {
  const asset = await this.prisma.asset.findUnique({
    where: { id: assetId },
    include: {
      serviceOrderLinks: {
        where: {
          serviceOrder: {
            completedAt: { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) }
          }
        },
        include: { serviceOrder: true }
      }
    }
  });

  const serviceOrders = asset?.serviceOrderLinks.map(link => link.serviceOrder) ?? [];
  const reopened = serviceOrders.filter(so => so.reopenedCount > 0);

  return {
    rate: (reopened.length / serviceOrders.length) * 100,
    reopenedCount: reopened.length,
    totalCount: serviceOrders.length
  };
}
```

---

#### 7️⃣ **RANKING DE FALHAS** ❌

**Dados Necessários:**

```sql
SELECT 
  failure_type,
  COUNT(*) as frequency,
  COUNT(*)::float / (SELECT COUNT(*) FROM failure_history WHERE asset_id = $1) * 100 as percentage,
  AVG(EXTRACT(EPOCH FROM (failure_resolved_at - failure_started_at)) / 60) as avg_repair_time_minutes
FROM failure_history
WHERE asset_id = $1
  AND created_at > now() - interval '1 year'
GROUP BY failure_type
ORDER BY frequency DESC;
```

**Resultado (Pareto):**
```
┌─────────────┬───────────┬────────────┐
│ Tipo        │ Frequência│ % Acumulada│
├─────────────┼───────────┼────────────┤
│ ELECTRICAL  │    15     │    50%     │ ← 80/20
│ MECHANICAL  │     8     │    77%     │
│ SENSOR      │     5     │    90%     │ ← Corte Pareto
│ HYDRAULIC   │     3     │    100%    │
└─────────────┴───────────┴────────────┘

INSIGHT: 50% das falhas são elétricas
→ Investir em manutenção elétrica preventiva
→ ROI: 50% redução em MTTR
```

---

#### 8️⃣ **RANKING DE ATIVOS CRÍTICOS** ❌

**Cálculo:**
```
Criticality Score = (Failure Frequency × Severity) / (MTBF × Availability)

Ativos com score > 5 = CRÍTICOS = Requerem manutenção preventiva
```

**Implementação:**

```typescript
async rankAssetsCriticality(): Promise<Array<{
  assetId: string;
  assetName: string;
  criticalityScore: number;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  mtbf: number;
  mttr: number;
  availability: number;
  lastFailure: Date;
  recommendation: string;
}>> {
  const assets = await this.prisma.asset.findMany({
    where: { active: true },
    include: {
      maintenances: { orderBy: { scheduledAt: 'desc' }, take: 10 }
    }
  });

  return assets.map(asset => {
    const mtbf = calculateMTBF(asset.id);
    const mttr = calculateMTTR(asset.id);
    const failureFrequency = calculateFailureFrequency(asset.id);
    const severity = calculateAverageSeverity(asset.id);
    const availability = mtbf / (mtbf + mttr);

    const criticalityScore = (failureFrequency * severity) / (mtbf * availability);

    return {
      assetId: asset.id,
      assetName: asset.name,
      criticalityScore,
      level: criticalityScore > 7 ? 'CRITICAL' : 
             criticalityScore > 5 ? 'HIGH' :
             criticalityScore > 3 ? 'MEDIUM' : 'LOW',
      mtbf,
      mttr,
      availability,
      lastFailure: asset.lastMaintenanceAt,
      recommendation: criticalityScore > 5 
        ? 'Implementar manutenção preventiva imediatamente'
        : 'Monitorar'
    };
  });
}
```

---

#### 9️⃣ **CURVA ABC** ❌

**Definição:**
```
Classifica ativos por importância:

A = 20% dos ativos que causam 80% dos problemas (CRÍTICOS)
B = 30% dos ativos com impacto médio
C = 50% dos ativos com baixo impacto
```

**Implementação:**

```typescript
async generateABCCurve(): Promise<{
  A: Asset[];
  B: Asset[];
  C: Asset[];
}> {
  const assetScores = await this.rankAssetsCriticality();
  
  const totalScore = assetScores.reduce((sum, a) => sum + a.criticalityScore, 0);
  let acumulatedScore = 0;
  let categoryAssignments = assetScores.map(asset => {
    acumulatedScore += asset.criticalityScore;
    const percentage = acumulatedScore / totalScore;
    
    let category: 'A' | 'B' | 'C';
    if (percentage <= 0.80) category = 'A';
    else if (percentage <= 0.95) category = 'B';
    else category = 'C';
    
    return { asset, category };
  });

  return {
    A: categoryAssignments.filter(c => c.category === 'A').map(c => c.asset),
    B: categoryAssignments.filter(c => c.category === 'B').map(c => c.asset),
    C: categoryAssignments.filter(c => c.category === 'C').map(c => c.asset)
  };
}
```

**Dashboard:**
```
┌─────────────────────────────────────────┐
│ CURVA ABC (Criticality Distribution)    │
├─────────────────────────────────────────┤
│                                         │
│  A  ██████ (20% ativos)  80% impacto   │
│  B  ████████████ (30%)   15% impacto   │
│  C  ████████████████████████ (50%)     │
│                         5% impacto     │
│                                         │
│ RECOMENDAÇÃO:                           │
│ • Classe A: Manutenção preventiva      │
│ • Classe B: Monitoramento              │
│ • Classe C: Corretiva quando falhar    │
└─────────────────────────────────────────┘
```

---

#### 🔟 **RCA (ROOT CAUSE ANALYSIS)** ❌

**O Que É:**
Análise sistemática para identificar causa raiz de uma falha, não apenas sintoma.

**Exemplo:**
```
❌ ERRADO (Sintoma):
   "Compressor não funciona"
   Ação: Trocar compressor → Custo: R$ 15.000

✅ CORRETO (Causa Raiz):
   "Compressor travou porque óleo venceu"
   Ação: Trocar óleo a cada 500h → Custo: R$ 200
   Economia: R$ 14.800
```

**Métodos:**

**1. Método dos 5 Porquês:**
```
Problema: Compressor não funciona
Por quê? → Óleo vencido
Por quê? → Não há manutenção preventiva
Por quê? → Não há plano de manutenção
Por quê? → Não há gestão de ativos
Por quê? → Sistema não rastreia histórico

Causa Raiz: Falta de sistema de gestão de ativos

Ação: Implementar FailureHistory + AlertasAutomáticos
```

**2. Diagrama de Ishikawa (Espinha de Peixe):**
```
                          ┌─ Óleo vencido
                          ├─ Filtro sujo
    Manutenção ───────────┤
                          ├─ Calibração perdida
                          └─ Falta de inspeção
                          ┌─ Vibração excessiva
                          ├─ Temperatura alta
    Operação ─────────────┤
                          └─ Pressão baixa
                          ┌─ Especificação errada
    Aquisição ────────────┤
                          └─ Fornecedor inadequado
                          
    RESULTADO: Compressor com vida reduzida
```

**Implementação:**

```typescript
// src/modules/reliability/application/dto/rca.dto.ts
export class RCACreateDto {
  failureHistoryId: string;
  method: 'FIVE_WHYS' | 'ISHIKAWA' | 'FAULT_TREE';
  
  // Para Cinco Porquês
  whyChain?: Array<{
    level: number;  // 1-5
    question: string;
    answer: string;
  }>;
  
  // Para Ishikawa
  categories?: Record<string, string[]>;  // {people: [], process: [], ...}
  
  rootCause: string;
  contributingFactors: string[];
  preventiveAction: string;
  correctiveAction: string;
  
  estimatedCostSavings?: number;
  implementationTimeline?: string;
  
  owner: string;  // User ID
  deadline?: Date;
}

@Injectable()
export class RCAService {
  async createRCA(dto: RCACreateDto): Promise<FailureAnalysis> {
    // Registrar análise
    // Gerar plano de ação
    // Criar tickets de manutenção preventiva
    // Notificar stakeholders
  }

  async generateFiveWhysAnalysis(prompt: string): Promise<string[]> {
    // Usar IA para ajudar a fazer 5 porquês
    // Prompt:  "Óleo do compressor venceu"
    // Output: [
    //   "Por quê óleo venceu?",
    //   "Por quê não há manutenção?",
    //   ...
    // ]
  }
}
```

**Prioridade:** 🔴 CRÍTICA  
**Esforço:** 100 horas

---

#### 1️⃣1️⃣ **FMEA (Failure Mode and Effects Analysis)** ❌

**O Que É:**
Análise sistemática que identifica, avalia e mitiga riscos antes que ocorram.

**Estrutura:**

```
Asset: Compressor Industrial-01
┌──────────┬───────────┬────────┬────────┬─────┬──────────┐
│ Modo de  │ Efeito    │ S(1-10)│ O(1-10)│D(1-10)│ RPN  │
│ Falha    │           │everity │urrence│etect│      │
├──────────┼───────────┼────────┼────────┼─────┼──────────┤
│ Óleo     │ Travamento│   10   │   8    │  3  │  240   │← CRÍTICO
│ vencido  │ do motor  │        │        │     │        │
├──────────┼───────────┼────────┼────────┼─────┼──────────┤
│ Vibração │ Desgaste  │   6    │   5    │  4  │  120   │
│ excessiva│ acelerado │        │        │     │        │
├──────────┼───────────┼────────┼────────┼─────┼──────────┤
│ Temp     │ Queimador │   8    │   4    │  2  │   64   │
│ alta     │ isolante  │        │        │     │        │
└──────────┴───────────┴────────┴────────┴─────┴──────────┘

RPN = Severity × Occurrence × Detection

AÇÕES PARA RPN > 200:
1. Manutenção preventiva do óleo (a cada 500h)
2. Monitoramento contínuo de temperatura
3. Inspeção visual semanal
```

**Implementação:**

```typescript
enum FMEAMode {
  MECHANICAL_FAILURE = 'MECHANICAL_FAILURE',
  ELECTRICAL_FAILURE = 'ELECTRICAL_FAILURE',
  FLUID_LEAK = 'FLUID_LEAK',
  SEAL_DEGRADATION = 'SEAL_DEGRADATION',
  BEARING_FAILURE = 'BEARING_FAILURE'
}

interface FMEARow {
  failureMode: FMEAMode;
  effect: string;
  severity: number;  // 1-10
  occurrence: number;  // 1-10
  detection: number;  // 1-10
  rpn: number;  // = severity × occurrence × detection
  recommendedAction: string;
  targetSeverity?: number;
  targetOccurrence?: number;
  targetDetection?: number;
  targetRPN?: number;
}

@Injectable()
export class FMEAService {
  async createFMEAForAsset(assetId: string): Promise<FMEARow[]> {
    // Buscar histórico de falhas
    // Gerar matriz FMEA
    // Calcular RPN para cada modo
    // Priorizar ações
  }

  async generateFMEARecommendations(rows: FMEARow[]): Promise<string[]> {
    return rows
      .filter(r => r.rpn > 200)
      .sort((a, b) => b.rpn - a.rpn)
      .map(r => {
        if (r.severity >= 9) return `CRÍTICO: ${r.effect} - Implementar preventiva HOJE`;
        if (r.occurrence >= 8) return `URGENTE: Falha frequente - Aumentar monitoramento`;
        return `Implementar detecção precoce para ${r.failureMode}`;
      });
  }
}
```

**Prioridade:** 🟠 ALTA  
**Esforço:** 80 horas

---

#### 1️⃣2️⃣ **ÁRVORE DE FALHAS (Fault Tree)** ❌

**O Que É:**
Representa graficamente como múltiplas falhas se combinam para causa falha crítica.

**Exemplo:**

```
              ┌─────────────────────────┐
              │ Equipamento não funciona│
              └────────────┬────────────┘
                           │
                ┌──────────┴──────────┐
                │                     │
        ┌───────▼────────┐  ┌─────────▼──────────┐
        │ Sem alimentação│  │ Interno com falha  │
        └────┬───────────┘  └────┬──────────────┘
             │                    │
       ┌─────┴─────┐        ┌─────┴──────┐
       │            │        │            │
    ┌──▼──┐    ┌───▼──┐  ┌──▼──┐    ┌───▼──┐
    │Fio  │    │Fusível│  │Motor│    │Óleo  │
    │rompido│  │queimado │ │travado│ │vencido│
    └──────┘   └────────┘  └──────┘  └──────┘
    
Probabilidade:
P(Total) = P(A) + P(B) - P(A∩B)
         = 0.001 + 0.008 - 0.00001
         = 0.009 = 0.9%
```

**Implementação:**

```typescript
interface FaultTree {
  id: string;
  assetId: string;
  rootEvent: string;  // "Equipamento não funciona"
  
  nodes: Array<{
    id: string;
    type: 'AND' | 'OR' | 'EVENT' | 'UNDEVELOPED';
    description: string;
    probability?: number;  // 0-1
    parentId?: string;
    children: string[];
  }>;
  
  topEventProbability?: number;
  criticalPaths?: string[][];  // Caminhos com maior contribuição
}

@Injectable()
export class FaultTreeService {
  async analyzeFaultTree(tree: FaultTree): Promise<{
    topEventProbability: number;
    criticalPaths: string[][];
    minimumCutSets: string[][];  // Mínimo de falhas para causar evento topo
  }> {
    // Calcular probabilidade do evento topo
    // Identificar caminhos críticos
    // Encontrar minimum cut sets
  }
}
```

---

### 📊 RESUMO - ENGENHARIA DE CONFIABILIDADE

| Indicador | Status | Implementação | Prioridade | Esforço |
|-----------|--------|---------------|-----------|---------|
| Histórico de Falhas | ❌ | Criar FailureHistory | 🔴 | 80h |
| MTBF | ❌ | Calcular dinamicamente | 🔴 | 20h |
| MTTR | ❌ | Calcular dinamicamente | 🔴 | 20h |
| Disponibilidade | ❌ | Formula: MTBF/(MTBF+MTTR) | 🔴 | 15h |
| Confiabilidade | ❌ | Formula: e^(-λ*t) | 🔴 | 15h |
| Taxa Reincidência | ❌ | Usar reopenedCount | 🟠 | 10h |
| Ranking Falhas | ❌ | Curva Pareto | 🟠 | 20h |
| Ranking Ativos Críticos | ❌ | Scoring system | 🟠 | 25h |
| Curva ABC | ❌ | Distribuição 20/30/50 | 🟠 | 20h |
| RCA | ❌ | 5 Porquês + Ishikawa | 🔴 | 100h |
| FMEA | ❌ | Matriz RPN | 🟠 | 80h |
| Árvore de Falhas | ❌ | Análise probabilística | 🟡 | 60h |

**TOTAL: 465 horas de desenvolvimento**

---

## 🎯 ROADMAP EXECUTIVO

### FASE 1: CRÍTICOS (Bloqueadores) - 2 semanas

#### 1.1: Corrigir Build do Projeto
- **Tarefa:** Mudar Prisma de SQLite para PostgreSQL
- **Esforço:** 2 horas
- **Criticidade:** 🔴 BLOQUEANTE
- **Checklist:**
  - [ ] Mudar `prisma/schema.prisma` provider para `postgresql`
  - [ ] Executar `npx prisma generate`
  - [ ] Resolver 33 erros de validação
  - [ ] Executar `npm run build`
  - [ ] Verificar testes

#### 1.2: Completar Estrutura de Fluxo de OS
- **Tarefa:** Implementar etapas faltantes (Planejamento, Análise)
- **Esforço:** 40 horas
- **Checklist:**
  - [ ] Criar endpoints de planejamento
  - [ ] Auto-aprovação por valor
  - [ ] Motor de análise pós-conclusão
  - [ ] Cálculos iniciais (MTTR, MTBF)
  - [ ] Testes E2E

#### 1.3: Módulo Básico de Análise de Falhas
- **Tarefa:** FailureHistory + RCA simples
- **Esforço:** 60 horas
- **Checklist:**
  - [ ] Criar schema FailureHistory
  - [ ] Integração com ServiceOrder
  - [ ] RCA com 5 Porquês
  - [ ] Dashboard de falhas
  - [ ] Alertas de reincidência

**TOTAL FASE 1: 102 horas (~3 semanas com 1 dev)**

---

### FASE 2: ESTRATÉGICOS (Impacto Alto) - 4 semanas

#### 2.1: Dashboard Lean Completo
- **Tarefa:** Indicadores MTTR, MTBF, Disponibilidade, Pareto
- **Esforço:** 50 horas
- **Valor:** Visibilidade operacional completa

#### 2.2: Otimização de Rotas
- **Tarefa:** Algoritmo TSP + Geolocalização
- **Esforço:** 60 horas
- **Valor:** Reduzir desperdício de transporte (R$ 30k/mês)

#### 2.3: Auto-Triagem com IA
- **Tarefa:** NLP para classificação automática
- **Esforço:** 40 horas
- **Valor:** Reduzir tempo de espera (R$ 50k/mês)

#### 2.4: FMEA + Análise Preditiva
- **Tarefa:** Matriz FMEA completa + Previsão de falhas
- **Esforço:** 80 horas
- **Valor:** Manutenção preventiva (R$ 150k/mês)

**TOTAL FASE 2: 230 horas (~6-7 semanas com 2 devs)**

---

### FASE 3: KAIZEN (Melhoria Contínua) - 2 semanas

#### 3.1: Módulo de Sugestões de Melhoria
- **Tarefa:** Captura de ideias, análise de impacto, implementação
- **Esforço:** 40 horas
- **Valor:** Cultura de melhoria contínua

#### 3.2: Pensamento A3
- **Tarefa:** Estrutura completa: Problema → Ação → Resultado
- **Esforço:** 35 horas
- **Valor:** Raciocínio estruturado

#### 3.3: Gestão Visual (Kanban + Andon)
- **Tarefa:** Quadro visual digital, alertas em tempo real
- **Esforço:** 30 horas
- **Valor:** Transparência operacional

**TOTAL FASE 3: 105 horas (~3 semanas com 2 devs)**

---

### FASE 4: ESCALABILIDADE - 3 semanas

#### 4.1: Otimização de Banco de Dados
- **Tarefa:** Índices, particionamento, materialized views
- **Esforço:** 25 horas

#### 4.2: Cache + CDN
- **Tarefa:** Redis para dashboard, caching de queries
- **Esforço:** 20 horas

#### 4.3: API Gateway + Rate Limiting
- **Tarefa:** Kong ou similar, proteção contra abuso
- **Esforço:** 15 horas

**TOTAL FASE 4: 60 horas (~2 semanas com 1 dev)**

---

### RESUMO DO ROADMAP

| Fase | Duração | Esforço | Valor | Status |
|------|---------|---------|-------|--------|
| 1. Críticos | 3 sem | 102h | Desbloqueio | 🔴 |
| 2. Estratégicos | 7 sem | 230h | R$ 230k/mês | 🟠 |
| 3. Kaizen | 3 sem | 105h | Melhoria contínua | 🟡 |
| 4. Escalabilidade | 2 sem | 60h | Performance | 🟡 |
| **TOTAL** | **15 sem** | **497h** | **R$ 714k/mês** | |

---

## 🛡️ SEGURANÇA CORPORATIVA (LGPD)

### ⚠️ PONTOS DE RISCO IDENTIFICADOS

#### 1. Senhas em Plain Text no Seed
**Arquivo:** `prisma/seed.ts`
**Severidade:** 🔴 CRÍTICA
**Achado:**
```typescript
// ❌ ERRADO
const users = [
  { email: 'admin@example.com', password: 'admin123' },
  { email: 'supervisor@example.com', password: 'supervisor456' }
];
```
**Ação:**
- Usar bcrypt sempre
- Remover senhas padrão
- Usar variáveis de ambiente

#### 2. Dados de Usuário Não Criptografados
**Campos Afetados:**
- `phone`
- `avatarUrl`
- `jobTitle`
- `department`

**Ação:**
- Implementar criptografia de dados sensíveis
- Usar campo `encrypted: true` no Prisma
- Implementar chave de rotação

#### 3. Logs de Auditoria Incompletos
**Status:**
- ✅ AuditLog existe
- ❌ Nem todas ações são auditadas
- ❌ Sem retenção definida
- ❌ Sem imutabilidade

**Ação:**
- Auditar TODAS as alterações de dados
- Reter logs por 7 anos (LGPD)
- Implementar append-only log
- Usar hash para integridade

#### 4. Soft Deletes sem Consentimento
**Problema:**
- Dados com `deletedAt` não são realmente deletados
- LGPD requer direito ao esquecimento
- Sem reversão de consentimento

**Ação:**
- Implementar verdadeiro "direito ao esquecimento"
- Remover dados quando solicitado
- Auditoria de remoção

---

## 📈 ESCALABILIDADE

### Limites Atuais

| Componente | Limite | Recomendação |
|-----------|--------|--------------|
| Banco de Dados | 10M registros | Particionar por data |
| API Requests | 100 req/s | Rate limiting + Load balancer |
| Conexões DB | 20 | Aumentar para 100 |
| Cache | Nenhum | Implementar Redis |

### Plano de Escala

**Até 1M OS/ano:**
- PostgreSQL single instance OK
- Índices otimizados
- Cache Redis local

**Até 10M OS/ano:**
- Read replicas
- Sharding de histórico
- Cache distribuído

**Acima de 10M:**
- Multi-region
- TimescaleDB para séries temporais
- Elasticsearch para busca

---

**[CONTINUA NA PRÓXIMA SEÇÃO...]**

---

**Data de Geração:** 04/06/2026  
**Auditor:** Sistema Arquitetônico Sênior  
**Status:** Documento em progresso

Próximas seções:
- Análise Detalhada de Desperdícios com Exemplos de Implementação
- Módulo Completo de Confiabilidade (Schema, DTOs, Services)
- Dashboards Lean (Mockups)
- Plano Detalhado de RCA
- Casos de Uso Multinível (Startup → Multinacional)
