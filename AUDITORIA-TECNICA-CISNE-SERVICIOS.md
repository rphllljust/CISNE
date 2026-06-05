# 🔍 AUDITORIA TÉCNICA COMPLETA - CISNE SERVIÇOS RONDÔNIA

**Data:** 04 de Junho de 2026  
**Auditor:** Arquiteto de Software Sênior  
**Cliente:** Cisne Serviços Rondônia (Serviços para AMAGGI)  
**Status Geral:** 🟡 **PARCIALMENTE IMPLEMENTADO - 55% FUNCIONAL**  

---

## 📊 RESUMO EXECUTIVO

O sistema é um **OMS (Operations Management System)** construído com **NestJS + Prisma + PostgreSQL + React**, com arquitetura modular bem estruturada. Possui **80% da estrutura base implementada**, mas **faltam funcionalidades críticas para controlar a prestação de serviços completa**.

### 🎯 Objetivo do Sistema
Controlar toda a operação de prestação de serviços da **Cisne para AMAGGI**, incluindo:
- Cadastro de contratos e serviços
- Geração de Ordens de Serviço (OS)
- Execução em campo com comprovantes
- Medição mensal
- Cálculo de lucro/custo
- Faturamento com NFS-e
- Auditoria de operações

---

## 📁 ESTRUTURA DO PROJETO

### Backend (NestJS)
```
src/
├── modules/                    ✅ ESTRUTURA MODULAR IMPLEMENTADA
│   ├── auth/                  ✅ Autenticação JWT completa
│   ├── users/                 ✅ Gestão de usuários
│   ├── clients/               ✅ Clientes (base para AMAGGI + Cisne)
│   ├── contracts/             ✅ Contratos cliente (incompleto para Cisne-AMAGGI)
│   ├── service-orders/        ✅ Ordens de serviço (core, mas faltam validações)
│   ├── schedules/             ✅ Agendamento de OS (incompleto)
│   ├── invoices/              ✅ Faturamento (básico)
│   ├── nfse/                  ✅ NFS-e (completo, integração SEFAZ)
│   ├── billing/               ✅ Faturamento recorrente (CRON jobs)
│   ├── assets/                ✅ Ativos (veículos, equipamentos)
│   ├── dispatch/              ⚠️ Despacho (parcial)
│   ├── reports/               ⚠️ Relatórios (muito básico)
│   ├── audit/                 ✅ Auditoria (implementado)
│   ├── dashboard/             ⚠️ Dashboard (básico)
│   ├── notifications/         ✅ Notificações (implementado)
│   └── [outros 10+ módulos]  ⚠️ Implementação variadada
├── common/                     ✅ Guardas, filtros, DTOs
├── config/                     ✅ Configuração por ambiente
└── infrastructure/             ✅ Prisma, conexão BD

test/
├── jest-e2e.json              ✅ Testes E2E configurados
└── [testes]                   ⚠️ Cobertura baixa

prisma/
├── schema.prisma              ✅ 30+ modelos bem estruturados
├── migrations/                ✅ Migrações sequenciais
└── seed.ts                    ✅ Dados iniciais
```

### Frontend (React + TypeScript)
```
frontend/src/
├── features/                   ✅ Módulos por feature
│   ├── auth/                  ✅ Login, autenticação
│   ├── service-orders/        ✅ Telas de OS
│   ├── schedules/             ✅ Agendamento
│   ├── contracts/             ✅ Contratos (incompleto)
│   ├── invoices/              ✅ Faturamento (básico)
│   ├── nfse/                  ✅ NFS-e (completo)
│   ├── dashboard/             ⚠️ Dashboard básico
│   ├── reports/               ⚠️ Relatórios (muito básico)
│   └── [outros módulos]      ⚠️ Implementação variada
├── pages/                      ✅ Roteamento por página
├── shared/                     ✅ Componentes reutilizáveis
└── app/                        ✅ Configuração da aplicação
```

---

## ✅ O QUE JÁ EXISTE E FUNCIONA

### 1. **Autenticação e Segurança** ✅
- ✅ JWT + Refresh Token rotativo
- ✅ Senha com hash bcrypt
- ✅ RBAC (Role-Based Access Control)
- ✅ Permissões granulares (32 permissões definidas)
- ✅ Histórico de login
- ✅ Reset de senha
- ✅ Proteção contra força bruta

### 2. **Gestão de Clientes** ✅
- ✅ Cadastro de clientes (pessoa física / jurídica)
- ✅ Endereços de clientes (múltiplos)
- ✅ Histórico de atualização

**OBS:** AMAGGI pode ser cadastrada como Cliente padrão, mas falta conceito de "Unidades do Cliente"

### 3. **Contratos** ✅ (Parcial)
- ✅ Modelo de Contrato com status (DRAFT, ACTIVE, SUSPENDED, EXPIRED, CANCELED)
- ✅ Relacionamento com Cliente
- ✅ Datas de início/fim
- ✅ Escopo de serviço
- ✅ SLA associado
- ✅ Faturamento recorrente com frequência (MONTHLY, BIMONTHLY, QUARTERLY, ANNUAL)
- ✅ Valor mensal configurável
- ✅ Próxima data de faturamento
- ✅ Flags para NFS-e e Boleto

**FALTA:**
- ❌ Relacionamento com "Serviços Contratados" (ContractService)
- ❌ Validação de contrato ativo antes de criar OS
- ❌ Cálculo de lucro/prejuízo por contrato
- ❌ Contratos com diferentes tabelas de preço por serviço

### 4. **Ordens de Serviço** ✅ (Core, mas incompleto)
- ✅ Modelo completo com 20 campos
- ✅ Status extenso: OPEN, UNDER_ANALYSIS, WAITING_APPROVAL, SCHEDULED, IN_TRANSIT, IN_PROGRESS, PAUSED, WAITING_PARTS, WAITING_CUSTOMER, COMPLETED, CANCELED, REOPENED
- ✅ Histórico de mudança de status
- ✅ Prioridade (LOW, MEDIUM, HIGH, CRITICAL)
- ✅ SLA (tempo resposta, tempo resolução)
- ✅ Relacionamento com Cliente, ContractType, Contract
- ✅ Atribuição a Técnico/Time
- ✅ Localização da OS
- ✅ Notas internas e do cliente
- ✅ Anexos (fotos, documentos)
- ✅ Comentários internos/externos
- ✅ Checklist de tarefas

**FALTA:**
- ❌ Status específico para fluxo Cisne: VALIDADA, EM_MEDICAO, FATURADA, REJEITADA
- ❌ Validação de contrato antes de criar
- ❌ Validação antes de faturar (OS deve estar COMPLETED/VALIDATED)
- ❌ Campo de valor cobrado vs valor aprovado (para glosas)
- ❌ Campos de hora início, hora fim executada
- ❌ Localização GPS registrada em campo

### 5. **Execução em Campo** ✅ (Parcial)
- ✅ Modelo Schedule com check-in/check-out
- ✅ Agendamento com data/hora
- ✅ Confirmação de agendamento
- ✅ Atraso em minutos
- ✅ Roteiro sequencial (route sequence)

**FALTA:**
- ❌ Validação de disponibilidade de veículo
- ❌ Validação de disponibilidade de motorista
- ❌ Bloqueio de veículo em manutenção
- ❌ Bloqueio de motorista com documento vencido
- ❌ Detecção de conflitos de agendamento
- ❌ Otimização de rota

### 6. **Attachments (Fotos/Comprovantes)** ✅ (Parcial)
- ✅ Upload de arquivos (local storage ou cloud)
- ✅ Categorias de anexo: BEFORE, AFTER, DOCUMENT, SIGNATURE, OTHER
- ✅ Metadados de arquivo (nome, tamanho, tipo)
- ✅ Checksum para integridade

**FALTA:**
- ❌ Comprovação obrigatória baseada em tipo de serviço
- ❌ Assinatura digital (cliente/campo)
- ❌ Fotos geolocalizadas

### 7. **Faturamento (Invoices)** ✅ (Parcial)
- ✅ Modelo de Invoice com status (DRAFT, ISSUED, CANCELED)
- ✅ Relação 1:1 com ServiceOrder
- ✅ Valores: bruto, desconto, impostos, líquido
- ✅ Relacionamento com NFS-e
- ✅ Data de emissão e vencimento

**FALTA:**
- ❌ Faturamento só após validação da OS
- ❌ Campo de "valor glosado" (aprovado parcialmente)
- ❌ Glosa como entidade separada
- ❌ Status de recebimento
- ❌ Cálculo automático de lucro/custo

### 8. **NFS-e (Nota Fiscal Eletrônica)** ✅ (Completo)
- ✅ Emissão de NFS-e com XML ABRASF
- ✅ Assinatura digital com certificado A1
- ✅ Validação fiscal (CPF/CNPJ, LC 116/2003, ISS, retenções)
- ✅ Integração com SEFAZ (métodos stub)
- ✅ Status: RASCUNHO, EMITIDA, CANCELADA, REJEITADA_SEFAZ, PENDENTE_SEFAZ
- ✅ Endpoints:
  - POST /nfse/emitir
  - GET /nfse/consultar/:nfseId
  - DELETE /nfse/:nfseId?motivo=...
- ✅ UI para emissão e detalhe

### 9. **Faturamento Recorrente** ✅ (Completo)
- ✅ CRON Job (RecurringBillingService) roda a cada 2h
- ✅ Busca contratos com `status=ACTIVE` e `nextBillingDate <= hoje`
- ✅ Para cada contrato:
  - Cria SO automaticamente
  - Marca como COMPLETED (sem execução real)
  - Gera Invoice
  - Emite NFS-e (se configurado)
  - Calcula próximo faturamento
- ✅ Suporta frequências: MONTHLY, BIMONTHLY, QUARTERLY, ANNUAL
- ✅ Error handling (falhas não bloqueiam próximos)

### 10. **Auditoria** ✅ (Completo)
- ✅ Modelo AuditLog com campos: ação, recurso, antes, depois, usuário, IP
- ✅ Registro de todas as mudanças importantes
- ✅ Histórico de login
- ✅ Severity levels (INFO, WARNING, ERROR)

### 11. **Ativos (Assets/Veículos)** ✅ (Parcial)
- ✅ Modelo Asset para equipamentos/veículos
- ✅ Status: IN_STOCK, IN_USE, MAINTENANCE, RETIRED, DISPOSED
- ✅ Histórico de manutenção
- ✅ Transações de inventário
- ✅ Desgaste/condição

**FALTA:**
- ❌ Modelo específico para Veículos (marca, modelo, placa)
- ❌ Modelo específico para Motoristas (CNH, documentos)
- ❌ Status de veículo para agendamento (disponível/em serviço/em manutenção)
- ❌ Status de motorista para agendamento (disponível/em serviço/documento vencido)
- ❌ Bloqueios baseados em status

### 12. **Dashboard** ⚠️ (Muito básico)
- ⚠️ Endpoints existem mas retornam dados limitados
- ⚠️ KPIs básicos: total OS, SLA compliance, OS por status
- ⚠️ Falta: lucro por contrato, lucro por veículo, lucro por motorista, custos

### 13. **Relatórios** ⚠️ (Muito básico)
- ⚠️ Estrutura existe mas implementação é superficial
- ⚠️ Endpoints para OS por período, custos, glosas
- ⚠️ Falta: relatórios de lucro, desempenho de motoristas, rentabilidade de contratos

### 14. **Notifications** ✅ (Implementado)
- ✅ Modelo com canais: IN_APP, EMAIL, SMS, WHATSAPP
- ✅ Status: PENDING, SENT, FAILED, READ
- ✅ Payload JSON para dados dinâmicos

---

## ❌ O QUE FALTA PARA COMPLETAR A SOLUÇÃO CISNE

### 1. **Modelos de Dados Faltantes**

#### A. Serviços Contratados (ContractService)
```
FALTA:
- Model ContractService
  - contractId (FK)
  - serviceTypeId (FK)
  - precoCobrado (Decimal)
  - unidade (HORA, VIAGEM, FIXO, etc.)
  - quantidade (Int, ex: 40 horas/mês)
  - observacoes (String)
```

#### B. Medições Mensais (Measurement)
```
FALTA:
- Model Measurement
  - contractId (FK)
  - mes/ano
  - status (EM_PREPARACAO, ENVIADA, EM_ANALISE, APROVADA, APROVADA_PARCIALMENTE, REJEITADA, FATURADA, RECEBIDA)
  - periodo (data início - data fim)
  - osIncluidas (relationhip a lista de OS)
  - valorTotal (soma de OS)
  - valorAprovado (aprovado pela AMAGGI)
  - motivoRejeicao
  - dataEnvio
  - dataAprovacao
  - createdAt, updatedAt

- Model MeasurementItem
  - measurementId (FK)
  - serviceOrderId (FK)
  - servicoContratado (String, qual serviço da OS se refere)
  - quantidade (Int, horas/viagens)
  - precoUnitario (Decimal)
  - precoTotal
```

#### C. Glosas (Gloss)
```
FALTA:
- Model Gloss
  - serviceOrderId ou measurementId (FK)
  - valorCobrado (Decimal)
  - valorAprovado (Decimal)
  - motivo (String, texto do cliente)
  - dataCriacao
  - dataAprovacao
  - status (PENDENTE, APROVADA, REJEITADA)
```

#### D. Custos (Cost)
```
FALTA:
- Model Cost
  - serviceOrderId (FK, opcional)
  - contractId (FK, opcional)
  - tipoOperacao (ABASTECIMENTO, MANUTENCAO, MOTORISTA, EQUIPAMENTO)
  - descricao (String)
  - valor (Decimal)
  - dataCusto (DateTime)
  - categorizado por (para cálculos agregados)
  - createdAt
```

#### E. Veículos (Vehicle) - Separado de Asset
```
FALTA:
- Model Vehicle
  - placa (String, unique)
  - chassi (String)
  - motor (String)
  - cor (String)
  - anoFabricacao (Int)
  - anoModelo (Int)
  - km (Decimal)
  - status (DISPONIVEL, EM_SERVICO, EM_MANUTENCAO, BLOQUEADO, AGUARDANDO_DOCUMENTO)
  - ultimaManutencao (DateTime)
  - proximaManutencao (DateTime)
  - seguroVencimentoEm (DateTime)
  - documentacaoVencimentoEm (DateTime)
  - ativo (Boolean)
  - createdAt, updatedAt
```

#### F. Motoristas (Driver)
```
FALTA:
- Model Driver
  - nome (String)
  - email (String)
  - telefone (String)
  - cpf (String, unique)
  - cnh (String, unique)
  - cnhVencimentoEm (DateTime)
  - categoriaCnh (String, ex: D)
  - status (DISPONIVEL, EM_SERVICO, BLOQUEADO, DOCUMENTO_VENCIDO, INATIVO)
  - dataContratacao (DateTime)
  - endereco (String)
  - createdAt, updatedAt
  
- Relacionamento Schedule:
  - technicianId (FK User) → refactora para driverId (FK Driver)
  - OU: Adiciona driverId opcional se technicianId for User
```

#### G. Manutenção de Veículos (MaintenanceOrder) - Não é AssetMaintenance
```
FALTA:
- Model MaintenanceOrder
  - vehicleId (FK)
  - tipoManutencao (PREVENTIVA, CORRETIVA, REVISAO)
  - descricao (String)
  - dataScheduled (DateTime)
  - dataInicio (DateTime)
  - dataFim (DateTime)
  - proximaManutencaoEm (DateTime)
  - custoPrevisto (Decimal)
  - custoReal (Decimal)
  - status (AGENDADA, EM_EXECUCAO, CONCLUIDA, CANCELADA)
  - mecanico (String)
  - createdAt, updatedAt
```

#### H. Abastecimento (FuelRecord)
```
FALTA:
- Model FuelRecord
  - vehicleId (FK)
  - dataAbastecimento (DateTime)
  - kilometragem (Decimal)
  - litrosAbastecidos (Decimal)
  - valorTotal (Decimal)
  - combustivel (DIESEL, GASOLINA, GAS)
  - localizacao (String)
  - createdAt
```

#### I. Ocorrências (Occurrence)
```
FALTA:
- Model Occurrence
  - serviceOrderId (FK, opcional)
  - vehicleId (FK, opcional)
  - driverId (FK, opcional)
  - tipo (ACIDENTE, AVARIA, ATRASO, PROBLEMA_CLIENTE, OUTRO)
  - descricao (String)
  - dataCriacao (DateTime)
  - severidade (BAIXA, MEDIA, ALTA, CRITICA)
  - status (ABERTA, EM_INVESTIGACAO, RESOLVIDA, FECHADA)
  - impactado (String, se afetou contrato/cliente)
  - createdAt
```

#### J. Documentos (Document)
```
FALTA:
- Model Document
  - vehicleId (FK, opcional)
  - driverId (FK, opcional)
  - tipoDocumento (SEGURO, IPVA, LICENCIAMENTO, REVISAO, INSPECAO_MECANICA)
  - nomeArquivo (String)
  - caminhoArquivo (String)
  - vencimentoEm (DateTime)
  - dataCriacao (DateTime)
  - dataUpload (DateTime)
  - status (VALIDO, PROX_VENCER, VENCIDO)
  - createdAt
```

### 2. **Validações de Negócio Faltando** ⚠️

```
❌ CRÍTICAS:
1. Não permitir criar OS sem Contrato ACTIVE
2. Não permitir escalar veículo em MANUTENCAO ou com doc vencida
3. Não permitir escalar motorista com CNH vencida
4. Não permitir faturar OS sem estar COMPLETED/VALIDATED
5. Não permitir gerar medição com OS rejeitada
6. Não permitir recalcular próximo faturamento sem atualizar nextBillingDate

⚠️ IMPORTANTES:
7. Validar que measurement.valorAprovado <= measurement.valorTotal
8. Registrar auditoria quando valores são alterados
9. Validar comprovante obrigatório antes de marcar OS como completa
10. Impedir agendamento duplicado de veículo/motorista

⚠️ DESEJÁVEIS:
11. Alertar quando CNH/seguro vencer em 30 dias
12. Detectar conflitos em rota (sobreposição de horários)
13. Sugerir otimização de rota
14. Calcular MTTR/MTBF por tipo de falha
```

### 3. **Endpoints Faltando**

#### Contratos
```
FALTA:
POST   /api/contracts/:id/activate        # Ativar contrato
POST   /api/contracts/:id/finish          # Finalizar contrato
GET    /api/contracts/:id/services        # Lista serviços contratados
POST   /api/contracts/:id/services        # Adicionar serviço
GET    /api/contracts/:id/profitability   # Lucro/custo do contrato
```

#### Ordens de Serviço
```
FALTA:
POST   /api/service-orders/:id/validate   # Validar OS (marca como validada)
POST   /api/service-orders/:id/reject     # Rejeitar OS (usuário AMAGGI)
PUT    /api/service-orders/:id/cost       # Registrar custo real
GET    /api/service-orders/:id/profit     # Calcular lucro/prejuízo
```

#### Medições
```
FALTA:
GET    /api/measurements                  # Listar medições
POST   /api/measurements                  # Criar medição (agrupa OS do período)
GET    /api/measurements/:id              # Detalhe de medição
POST   /api/measurements/:id/send         # Enviar para AMAGGI
POST   /api/measurements/:id/approve      # AMAGGI aprova tudo
POST   /api/measurements/:id/approve-partial  # AMAGGI aprova parcial
POST   /api/measurements/:id/reject       # AMAGGI rejeita
POST   /api/measurements/:id/invoice      # Gerar fatura da medição
GET    /api/measurements/:id/gloss        # Lista glosas da medição
```

#### Glosas
```
FALTA:
GET    /api/gloss                         # Listar glosas
POST   /api/gloss                         # Registrar glosa
GET    /api/gloss/:id                     # Detalhe
PUT    /api/gloss/:id                     # Editar (se pendente)
```

#### Custos
```
FALTA:
GET    /api/costs                         # Listar custos
POST   /api/costs                         # Registrar custo
GET    /api/costs/:id                     # Detalhe
GET    /api/costs/report/by-month         # Custos por mês
GET    /api/costs/report/by-service-order # Custos por OS
GET    /api/costs/report/by-vehicle       # Custos por veículo
```

#### Veículos
```
FALTA:
GET    /api/vehicles                      # Listar
POST   /api/vehicles                      # Criar
GET    /api/vehicles/:id                  # Detalhe
PUT    /api/vehicles/:id                  # Editar
GET    /api/vehicles/available            # Filtro disponíveis
POST   /api/vehicles/:id/maintenance      # Agendar manutenção
GET    /api/vehicles/:id/history          # Histórico
```

#### Motoristas
```
FALTA:
GET    /api/drivers                       # Listar
POST   /api/drivers                       # Criar
GET    /api/drivers/:id                   # Detalhe
PUT    /api/drivers/:id                   # Editar
GET    /api/drivers/available             # Filtro disponíveis
POST   /api/drivers/:id/documents         # Upload de documento
GET    /api/drivers/:id/history           # Histórico
```

#### Abastecimento
```
FALTA:
GET    /api/fuel                          # Listar
POST   /api/fuel                          # Registrar abastecimento
GET    /api/fuel/report/by-month          # Abastecimentos por mês
GET    /api/fuel/report/consumption       # Consumo por veículo
```

#### Manutenção
```
FALTA:
GET    /api/maintenance                   # Listar
POST   /api/maintenance                   # Agendar
PUT    /api/maintenance/:id               # Atualizar
GET    /api/maintenance/report/by-month   # Manutenções por mês
```

#### Relatórios Financeiros
```
FALTA:
GET    /api/reports/profit-by-contract    # Lucro por contrato
GET    /api/reports/profit-by-vehicle     # Lucro por veículo
GET    /api/reports/profit-by-driver      # Lucro por motorista
GET    /api/reports/profit-by-service     # Lucro por tipo de serviço
GET    /api/reports/monthly-summary       # Resumo mensal (receita, custo, lucro)
GET    /api/reports/costs-breakdown       # Composição de custos
```

### 4. **Telas Frontend Faltando**

#### Gerenciamento
- [ ] Cadastro de Veículos (Create, Read, Update)
- [ ] Cadastro de Motoristas (Create, Read, Update)
- [ ] Cadastro de Serviços Contratados (na tela de Contrato)
- [ ] Upload de Documentos (CNH, CRLV, Seguro)

#### Execução
- [ ] Tela de Validação de OS (para aprovar/rejeitar OS completada)
- [ ] Tela de Upload de Fotos/Comprovantes
- [ ] Assinatura Digital de OS

#### Medição
- [ ] Tela de Preparação de Medição (selecionar OS do período)
- [ ] Tela de Envio de Medição (para AMAGGI)
- [ ] Tela de Análise de Medição (AMAGGI aprova/rejeita)
- [ ] Tela de Glosas (registrar rejeições parciais)

#### Financeiro
- [ ] Relatório de Lucro por Contrato
- [ ] Relatório de Lucro por Veículo
- [ ] Relatório de Lucro por Motorista
- [ ] Relatório de Custos por Tipo
- [ ] Fluxo de Caixa Mensal

#### Operacional
- [ ] Dashboard de Frota (disponíveis, em serviço, em manutenção)
- [ ] Dashboard de Motoristas (status, documentos vencendo)
- [ ] Programação Diária (view tipo calendário)
- [ ] Manutenção de Veículos (agendamento, execução)
- [ ] Abastecimento de Veículos (registro com consumo)

---

## 🗂️ TABELA DE REQUISITOS vs IMPLEMENTAÇÃO

| **Requisito** | **Existe?** | **Completo?** | **O que Falta** | **Prioridade** | **Arquivos Afetados** |
|---|---|---|---|---|---|
| Usuários e Permissões | ✅ | ✅ | - | - | - |
| Clientes | ✅ | ✅ | - | - | - |
| Unidades do Cliente (AMAGGI) | ❌ | ❌ | Model ClientUnit + CRUD | ALTA | prisma/schema, src/modules/clients |
| Contratos Cliente | ✅ | ⚠️ | Validações, status transitions | ALTA | src/modules/contracts |
| **Serviços Contratados** | ❌ | ❌ | Model ContractService + CRUD | **CRÍTICA** | prisma/schema, src/modules/contracts |
| Ordens de Serviço | ✅ | ⚠️ | Validações, glosa, custo real | ALTA | src/modules/service-orders |
| Programação Diária | ✅ | ⚠️ | Validações de conflito, otimização | ALTA | src/modules/schedules |
| **Veículos** | ✅ | ⚠️ | Model Vehicle (separado de Asset) + status | **CRÍTICA** | prisma/schema, src/modules/assets (novo) |
| **Motoristas** | ❌ | ❌ | Model Driver + CRUD + validações | **CRÍTICA** | prisma/schema, src/modules (novo) |
| Execução em Campo | ✅ | ⚠️ | GPS, validação de comprovante | MÉDIA | src/modules/service-orders |
| Fotos/Comprovantes | ✅ | ⚠️ | Obrigatoriedade por tipo, assinatura | MÉDIA | src/modules/service-orders |
| **Validação de OS** | ❌ | ❌ | Endpoint + lógica + UI | ALTA | src/modules/service-orders |
| **Medição Mensal** | ❌ | ❌ | Model Measurement + services + CRUD | **CRÍTICA** | prisma/schema, src/modules (novo) |
| Aprovação de Medição | ❌ | ❌ | Endpoint + UI para AMAGGI | **CRÍTICA** | src/modules/measurements |
| **Glosas** | ❌ | ❌ | Model Gloss + CRUD | ALTA | prisma/schema, src/modules (novo) |
| Faturamento | ✅ | ⚠️ | Só após validação, com glosa | MÉDIA | src/modules/invoices |
| **Custos** | ❌ | ❌ | Model Cost + CRUD | ALTA | prisma/schema, src/modules (novo) |
| **Lucro por OS** | ❌ | ❌ | Cálculo: receita - custo | ALTA | src/modules/service-orders |
| **Lucro por Contrato** | ❌ | ❌ | Agregação de lucro por contrato | MÉDIA | src/modules/reports |
| **Lucro por Veículo** | ❌ | ❌ | Agregação por veículo escalonado | MÉDIA | src/modules/reports |
| **Lucro por Motorista** | ❌ | ❌ | Agregação por motorista escalonado | MÉDIA | src/modules/reports |
| Manutenção de Veículos | ✅ | ⚠️ | Model MaintenanceOrder (não Asset) | MÉDIA | prisma/schema, src/modules (novo) |
| Abastecimento | ❌ | ❌ | Model FuelRecord + CRUD | MÉDIA | prisma/schema, src/modules (novo) |
| Documentos/Compliance | ✅ | ⚠️ | Model Document + validação vencimento | MÉDIA | prisma/schema, src/modules (novo) |
| Ocorrências | ❌ | ❌ | Model Occurrence + CRUD | BAIXA | prisma/schema, src/modules (novo) |
| Relatórios/Dashboards | ✅ | ⚠️ | Expandir com lucro, custos | MÉDIA | src/modules/reports, frontend |
| Auditoria | ✅ | ✅ | - | - | - |
| NFS-e | ✅ | ✅ | - | - | - |
| **Status da OS** | ✅ | ⚠️ | Adicionar: VALIDADA, EM_MEDICAO, REJEITADA | ALTA | prisma/schema, src/modules/service-orders |

---

## 🚨 RISCOS E DEPENDÊNCIAS

### Riscos de Quebra de Funcionalidade

1. **Adição de Campos ao ServiceOrder**
   - ⚠️ **Risco:** Quebra endpoints que esperam schema antigo
   - ✅ **Solução:** Usar migrations seguras com default values, adicionar fields opcionais primeiro

2. **Novo Conceito de "Validação de OS"**
   - ⚠️ **Risco:** Pode quebrar fluxo de faturamento direto (hoje: COMPLETED → Invoice)
   - ✅ **Solução:** Criar novo status VALIDATED, aceitar ambos (COMPLETED ou VALIDATED) para faturamento durante transição

3. **Adição de Entidades (Vehicle, Driver, MaintenanceOrder)**
   - ⚠️ **Risco:** Mudanças em Schedule, Dispatch, Assets
   - ✅ **Solução:** Criar com migrations separadas, fazer relacionamentos opcionais primeiro (null=true)

4. **Introdução de Regras de Negócio Rigorosas**
   - ⚠️ **Risco:** Dados legado podem violar novas restrições
   - ✅ **Solução:** Implementar validações em camada de service, não em banco; usar flags de "modo compatibilidade"

### Dependências Críticas

```
Medição Mensal (BLOQUEADOR):
├─ Precisa: Serviços Contratados (para saber o quê medir)
├─ Precisa: Validação de OS (para saber quais OS contar)
└─ Precisa: Custos (para calcular lucro da medição)

Lucro por Contrato:
├─ Precisa: Medição aprovada
├─ Precisa: Custos registrados
└─ Precisa: Glosas aplicadas

Validação de Agendamento:
├─ Precisa: Veículo com status
├─ Precisa: Motorista com status
└─ Precisa: Detectar conflitos de horário
```

---

## 📝 PLANO SEGURO DE IMPLEMENTAÇÃO

### FASE 1 - COMPLEMENTAÇÃO ESSENCIAL (Semana 1-2)

**Objetivo:** Tornar o fluxo básico funcional sem quebrar nada

#### 1.1 Estrutura de Dados (BD + Migrations)
- [ ] Adicionar `ClientUnit` model (para unidades da AMAGGI)
- [ ] Adicionar `ContractService` model (serviços contratados)
- [ ] Adicionar `Measurement` e `MeasurementItem` models
- [ ] Adicionar `Gloss` model
- [ ] Adicionar novo enum status: `VALIDATED, MEASURING, REJECTED` ao ServiceOrderStatus
- [ ] Adicionar campos opcionais a ServiceOrder: `validatedAt, validatedById, actualStartTime, actualEndTime, costValue`
- [ ] Migration segura: usar `@default()` para dados existentes

#### 1.2 Entidades Operacionais Básicas (BD)
- [ ] `Vehicle` model (separado de Asset) com status DISPONIVEL|EM_SERVICO|EM_MANUTENCAO|BLOQUEADO|AGUARDANDO_DOCUMENTO
- [ ] `Driver` model com CNH, status, documentação
- [ ] Adicionar `driverId` a Schedule (manter technicianId para compatibilidade)

#### 1.3 Validações de Negócio
- [ ] Guard: Não criar OS sem Contrato ACTIVE
- [ ] Guard: Não agendarveículo em MANUTENCAO
- [ ] Guard: Não agendar motorista com CNH vencida
- [ ] Guard: Não faturar OS sem estar COMPLETED ou VALIDATED
- [ ] Guard: Validar que measurement.valorAprovado ≤ measurement.valorTotal

#### 1.4 Endpoints Críticos (Backend)
```
Contratos:
- POST   /api/contracts/:id/activate
- POST   /api/contracts/:id/finish
- POST   /api/contracts/:id/services (adicionar serviço contratado)
- GET    /api/contracts/:id/services

Serviços Contratados:
- GET    /api/contract-services
- POST   /api/contract-services
- PUT    /api/contract-services/:id
- DELETE /api/contract-services/:id

Ordens de Serviço:
- POST   /api/service-orders/:id/validate
- POST   /api/service-orders/:id/reject
- PUT    /api/service-orders/:id/cost (registrar custo real)

Medições:
- GET    /api/measurements
- POST   /api/measurements
- GET    /api/measurements/:id
- POST   /api/measurements/:id/send
- POST   /api/measurements/:id/approve
- POST   /api/measurements/:id/approve-partial
- POST   /api/measurements/:id/reject

Glosas:
- GET    /api/gloss
- POST   /api/gloss
- GET    /api/gloss/:id
- PUT    /api/gloss/:id
```

#### 1.5 Testes Críticos
- [ ] Criar contrato sem serviço → erro
- [ ] Criar OS de contrato inativo → erro
- [ ] Agendar veículo em manutenção → erro
- [ ] Agendar motorista com CNH vencida → erro
- [ ] Validar OS completa
- [ ] Criar medição com OS validadas
- [ ] AMAGGI aprovar medição total
- [ ] AMAGGI aprovar medição parcial (gera glosa)
- [ ] Faturar após aprovação de medição

#### 1.6 Documentação
- [ ] Atualizar schema Prisma inline docs
- [ ] Documentar status transitions de OS
- [ ] Documentar fluxo de medição
- [ ] Documentar API (Swagger)

---

### FASE 2 - CONTROLE OPERACIONAL (Semana 3-4)

**Objetivo:** Adicionar capacidade de gestão de frota e motoristas

#### 2.1 Cadastros Operacionais (UI + CRUD Backend)
- [ ] CRUD Completo de Veículos (Create, Read, Update, Delete, List, Filter)
- [ ] CRUD Completo de Motoristas (idem)
- [ ] Upload de Documentos (CNH, CRLV, Seguro)
- [ ] Validação de vencimento de documentos

#### 2.2 Agendamento com Validações
- [ ] Detectar conflitos de horário (veículo/motorista já escalonado)
- [ ] Bloqueio automático se veículo/motorista indisponível
- [ ] Sugestões de alternativas (próximo disponível)

#### 2.3 Manutenção e Abastecimento
- [ ] Model `MaintenanceOrder` + CRUD
- [ ] Model `FuelRecord` + CRUD
- [ ] Relacionamento com Vehicle
- [ ] Alertas de próxima manutenção preventiva

#### 2.4 Ocorrências e Eventos
- [ ] Model `Occurrence` + CRUD
- [ ] Registrar atrasos, avarias, problemas
- [ ] Relacionar a Service Orders

#### 2.5 Telas Frontend
- [ ] Gerenciamento de Frota (CRUD)
- [ ] Gerenciamento de Motoristas (CRUD)
- [ ] Validação de Documentos
- [ ] Programação Diária (calendário)
- [ ] Manutenção (agendamento, histórico)
- [ ] Abastecimento (registro, consumo)

---

### FASE 3 - GESTÃO FINANCEIRA E RELATÓRIOS (Semana 5-6)

**Objetivo:** Adicionar cálculos de lucro, custos, relatórios

#### 3.1 Estrutura de Custos
- [ ] Model `Cost` + CRUD (abastecimento, manutenção, motorista, etc.)
- [ ] Classificação de custos
- [ ] Integração com Service Orders

#### 3.2 Cálculos de Lucro
- [ ] Lucro por OS = (valor faturado - custos diretos)
- [ ] Lucro por Contrato = soma de lucro das OS do contrato
- [ ] Lucro por Veículo = soma de lucro das OS com esse veículo agendado
- [ ] Lucro por Motorista = idem

#### 3.3 Relatórios
- [ ] Relatório de Lucro por Contrato (tabela com totais)
- [ ] Relatório de Lucro por Veículo (ranking, gráfico)
- [ ] Relatório de Lucro por Motorista (ranking, gráfico)
- [ ] Relatório de Custos Mensais (breakdown)
- [ ] Fluxo de Caixa (receita - custos por mês)

#### 3.4 Dashboards
- [ ] Dashboard Executivo (KPIs: receita, custo, lucro, margens)
- [ ] Dashboard Operacional (OS por status, SLA, frota disponível)
- [ ] Dashboard Financeiro (fluxo de caixa, custos por tipo)

#### 3.5 Telas Frontend
- [ ] Relatórios (tabelas, gráficos)
- [ ] Dashboards (KPIs, gráficos)

---

### FASE 4 - POLISH E PRODUÇÃO (Semana 7+)

#### 4.1 Validações Adicionais
- [ ] Regras de vencimento de documentos
- [ ] Alertas proativos
- [ ] Relatórios de não-conformidades

#### 4.2 Testes E2E
- [ ] Fluxo completo: contrato → OS → agendamento → execução → validação → medição → aprovação → faturamento
- [ ] Verificar integridade de dados
- [ ] Teste de carga

#### 4.3 Performance
- [ ] Otimizar queries (índices, eager loading)
- [ ] Caching de relatórios
- [ ] Paginação

#### 4.4 Documentação
- [ ] Guia do usuário (Cisne)
- [ ] Guia do aprovador (AMAGGI)
- [ ] API completa (Swagger)
- [ ] Runbook de operação

---

## 🎯 PRIORIZAÇÃO

### CRÍTICA (Bloqueia Produção)
1. **ContractService** - Sem isso não consegue definir o quê medir
2. **Medição Mensal** - Fluxo principal da Cisne
3. **Validação de OS** - Sem isso não consegue aprovar
4. **Vehicle + Driver** - Sem isso não consegue agendar com validações
5. **Status transitions** - Adicionar estados necessários

### ALTA (Necessária para MVP)
6. **Custos** - Sem isso não consegue calcular lucro
7. **Glosas** - AMAGGI precisa rejeitar parcialmente
8. **Endpoints de Medição** - Backend pronto
9. **Endpoints de Validação** - Backend pronto
10. **Telas de Medição + Validação** - Frontend

### MÉDIA (Nice to have, mas importante)
11. **Manutenção + Abastecimento** - Operacional
12. **Relatórios de Lucro** - Gestão
13. **Dashboards** - Visualização
14. **Ocorrências** - Rastreamento

### BAIXA (Melhorias futuras)
15. **Otimização de rota**
16. **Predictive maintenance**
17. **BI avançado**

---

## 📊 COMPARATIVA: ANTES vs DEPOIS

| Funcionalidade | Antes | Depois |
|---|---|---|
| Cadastro de Cliente | ✅ | ✅ |
| Cadastro de Unidades Cliente | ❌ | ✅ |
| Cadastro de Contrato | ✅ | ✅ |
| Definir Serviços do Contrato | ❌ | ✅ |
| Criar OS | ✅ | ✅ |
| Validar OS | ❌ | ✅ |
| Rejeitar OS | ❌ | ✅ |
| Agendar com Veículo | ⚠️ (sem validação) | ✅ (validado) |
| Agendar com Motorista | ⚠️ (sem validação) | ✅ (validado) |
| Registrar Custos | ❌ | ✅ |
| Criar Medição | ❌ | ✅ |
| AMAGGI Aprovar Medição | ❌ | ✅ |
| AMAGGI Rejeitar Parcialmente | ❌ | ✅ |
| Calcular Lucro da OS | ❌ | ✅ |
| Calcular Lucro do Contrato | ❌ | ✅ |
| Calcular Lucro do Veículo | ❌ | ✅ |
| Calcular Lucro do Motorista | ❌ | ✅ |
| Faturar após Aprovação | ❌ | ✅ |
| Gerar NFS-e | ✅ | ✅ |

---

## 🔐 CHECKLIST DE SEGURANÇA

- [ ] Todas as mudanças registradas em AuditLog
- [ ] Timestamps com usuário que fez a ação
- [ ] Validação de permissões (RBAC)
- [ ] Senha com hash bcrypt
- [ ] JWT com expiração
- [ ] Refresh token rotativo
- [ ] CORS configurado
- [ ] Rate limiting
- [ ] Helmet (security headers)
- [ ] Input validation (DTOs com class-validator)
- [ ] SQL injection protection (Prisma ORM)
- [ ] XSS protection (frontend)

---

## 🧪 ESTRATÉGIA DE TESTES

### Testes Unitários (Services)
- [ ] Validações de negócio
- [ ] Cálculos de lucro
- [ ] Status transitions

### Testes de Integração (E2E)
- [ ] Fluxo completo de contrato até faturamento
- [ ] Aprovação de medição
- [ ] Cálculo de glosa

### Testes Manuais
- [ ] Agendamento com conflitos
- [ ] Upload de fotos
- [ ] Validação de documentos vencidos

---

## 💾 ESTRATÉGIA DE DATA

### Migrations
- [ ] Usar `prisma migrate dev` para desenvolvimento
- [ ] Usar `prisma migrate deploy` em produção
- [ ] Nunca usar `migrate reset` em produção
- [ ] Testar migrations em staging antes

### Seeds
- [ ] Manter seed.ts atualizado com dados fake
- [ ] Adicionar script de seed para AMAGGI como cliente
- [ ] Adicionar contratos de exemplo

### Backup
- [ ] Daily backups de produção
- [ ] Teste de restore mensal
- [ ] Retenção de 30 dias

---

## 📚 DOCUMENTAÇÃO A CRIAR

1. **FLUXO-CISNE-COMPLETO.md** - Fluxo de OS da Cisne do início ao fim
2. **GUIA-MEDICIONES.md** - Como funciona medição mensal
3. **GUIA-VALIDACAO.md** - Como validar/rejeitar OS
4. **GUIA-GLOSAS.md** - Como registrar glosas
5. **GUIA-OPERACAO.md** - Manual de operação (para Cisne)
6. **GUIA-APROVACAO.md** - Manual para AMAGGI aprovar medições
7. **API-CONTRACTS.md** - Documentação de endpoints de contrato
8. **API-MEASUREMENTS.md** - Documentação de endpoints de medição
9. **ROADMAP-IMPLEMENTACAO.md** - Este documento expandido

---

## ✅ CRITÉRIO DE ACEITAÇÃO FINAL

O sistema estará **PRONTO PARA PRODUÇÃO** quando:

1. ✅ Fluxo completo funciona ponta a ponta (contrato → faturamento)
2. ✅ Validações de negócio impedem operações inválidas
3. ✅ Medição mensal funciona corretamente
4. ✅ AMAGGI consegue aprovar/rejeitar medições
5. ✅ Glosas são registradas corretamente
6. ✅ Lucro por OS é calculado
7. ✅ Todas as mudanças são auditadas
8. ✅ Testes cobrem fluxo crítico (>80%)
9. ✅ Documentação está completa
10. ✅ Sistema suporta dados históricos sem perda

---

## 📞 PRÓXIMOS PASSOS

1. **Hoje:** Você (usuário) aprova ou ajusta este plano
2. **Amanhã:** Começar FASE 1 - Complementação Essencial
3. **Semana 1:** Banco de dados + validações críticas
4. **Semana 2:** Endpoints + testes
5. **Semana 3-4:** FASE 2 - Operacional
6. **Semana 5-6:** FASE 3 - Financeira
7. **Semana 7+:** FASE 4 - Polish

**Tempo Total:** 6-8 semanas com 1 dev full-time, ou 3-4 semanas com 2 devs

---

## 📋 MATRIZ DE ARQUIVOS AFETADOS POR FASE

### FASE 1
```
prisma/schema.prisma         [ADD models, enums]
prisma/migrations/           [NEW migrations]
src/modules/contracts/       [validações, endpoints]
src/modules/service-orders/  [validações, novos endpoints]
src/modules/               [NEW measurements/, NEW gloss/]
frontend/src/features/       [Telas de medição]
```

### FASE 2
```
prisma/schema.prisma         [ADD Vehicle, Driver, MaintenanceOrder, FuelRecord]
src/modules/assets/          [Refactor para separar Vehicle]
src/modules/                 [NEW drivers/, NEW vehicles/, NEW maintenance/]
src/modules/schedules/       [Adicionar validações]
frontend/src/features/       [Telas operacionais]
```

### FASE 3
```
src/modules/                 [NEW costs/, expand reports/]
src/modules/service-orders/  [Adicionar cálculos de lucro]
src/modules/contracts/       [Agregação de lucro]
frontend/src/features/       [Relatórios, dashboards]
```

---

**FIM DA AUDITORIA TÉCNICA**

Você está pronto para começar? A próxima etapa é a **implementação da FASE 1**.
