# 📊 TABELA DETALHADA: REQUISITOS vs IMPLEMENTAÇÃO ATUAL

**Data:** 04 de Junho de 2026  
**Status:** Auditoria Técnica Completa  

---

## 🎯 LEGENDA
- ✅ **Implementado e Funcional**
- ⚠️ **Parcialmente Implementado / Incompleto**
- ❌ **Não Implementado**
- 🔴 **Crítico para Iniciar**

---

## 📋 TABELA PRINCIPAL

| # | Requisito | Existe? | Completo? | O que Falta | Prioridade | Arquivos Chave |
|---|-----------|---------|-----------|-------------|------------|-----------------|
| **USUARIOS E AUTENTICACAO** |
| 1 | Cadastro de Usuários | ✅ | ✅ | - | - | `src/modules/users` |
| 2 | Autenticação JWT | ✅ | ✅ | - | - | `src/modules/auth` |
| 3 | Refresh Token | ✅ | ✅ | - | - | `src/modules/auth` |
| 4 | RBAC (Perfis e Permissões) | ✅ | ✅ | - | - | `src/modules/users, auth` |
| 5 | Reset de Senha | ✅ | ✅ | - | - | `src/modules/auth` |
| **CLIENTES E CONTRATOS** |
| 6 | Cadastro de Cliente | ✅ | ✅ | - | - | `src/modules/clients` |
| 7 | Múltiplos Endereços de Cliente | ✅ | ✅ | - | - | `src/modules/clients` |
| 8 | **Unidades do Cliente (AMAGGI)** | 🔴 ❌ | ❌ | Model `ClientUnit` com CRUD | **🔴 ALTA** | `prisma/schema` |
| 9 | Cadastro de Contrato | ✅ | ⚠️ | Validações (contrato ativo), transitions | ALTA | `src/modules/contracts` |
| 10 | Status de Contrato | ✅ | ✅ | 5 estados: DRAFT, ACTIVE, SUSPENDED, EXPIRED, CANCELED | - | `prisma/schema` |
| 11 | **Serviços Contratados** | 🔴 ❌ | ❌ | Model `ContractService` (qual serviço, preço, quantidade) | **🔴 CRÍTICA** | `prisma/schema, src/modules/contracts` |
| 12 | SLA por Contrato | ✅ | ✅ | - | - | `src/modules/contracts` |
| 13 | Faturamento Recorrente | ✅ | ✅ | CRON automático | - | `src/modules/billing` |
| **ORDENS DE SERVICO** |
| 14 | Criar Ordem de Serviço | ✅ | ⚠️ | Validar contrato ativo | ALTA | `src/modules/service-orders` |
| 15 | Status da OS | ✅ | ⚠️ | 12 status, mas **faltam: VALIDADA, EM_MEDICAO, REJEITADA** | ALTA | `prisma/schema` |
| 16 | Histórico de Status | ✅ | ✅ | Com usuário, timestamp, motivo | - | `src/modules/service-orders` |
| 17 | **Validação de OS** | 🔴 ❌ | ❌ | Endpoint POST `/service-orders/:id/validate` | **ALTA** | `src/modules/service-orders` |
| 18 | **Rejeição de OS** | 🔴 ❌ | ❌ | Endpoint POST `/service-orders/:id/reject` | **ALTA** | `src/modules/service-orders` |
| 19 | Atribuição a Técnico/Time | ✅ | ✅ | - | - | `src/modules/service-orders` |
| 20 | Localização da OS | ✅ | ✅ | Endereço + GPS opcional | - | `src/modules/service-orders` |
| 21 | Anexos (Fotos/Documentos) | ✅ | ⚠️ | Upload funciona, falta obrigatoriedade por tipo | MÉDIA | `src/modules/service-orders` |
| 22 | Checklist de Tarefas | ✅ | ✅ | - | - | `src/modules/service-orders` |
| 23 | Comentários Internos/Externos | ✅ | ✅ | - | - | `src/modules/service-orders` |
| 24 | **Hora Início Real** | 🔴 ❌ | ❌ | Campo `actualStartTime` no DB + endpoint | ALTA | `prisma/schema, src/modules/service-orders` |
| 25 | **Hora Fim Real** | 🔴 ❌ | ❌ | Campo `actualEndTime` no DB + endpoint | ALTA | `prisma/schema, src/modules/service-orders` |
| 26 | **Custo Real** | 🔴 ❌ | ❌ | Campo `costValue` ou relação a Model `Cost` | ALTA | `prisma/schema, src/modules/service-orders` |
| **EXECUCAO EM CAMPO** |
| 27 | Programação (Schedule) | ✅ | ⚠️ | Sem validação de conflito | ALTA | `src/modules/schedules` |
| 28 | Check-in / Check-out | ✅ | ✅ | - | - | `src/modules/schedules` |
| 29 | Confirmação de Agendamento | ✅ | ✅ | - | - | `src/modules/schedules` |
| 30 | **Validação de Conflitos** | 🔴 ❌ | ❌ | Detectar sobreposição de horários | ALTA | `src/modules/schedules` |
| 31 | **Bloqueio se Veículo Indisponível** | 🔴 ❌ | ❌ | Validar vehicle.status != MAINTENANCE | ALTA | `src/modules/schedules` |
| 32 | **Bloqueio se Motorista Indisponível** | 🔴 ❌ | ❌ | Validar driver.status != BLOCKED e CNH não vencida | ALTA | `src/modules/schedules` |
| **FROTA E EQUIPAMENTOS** |
| 33 | Cadastro de Veículos | ✅ | ⚠️ | Asset existe, mas falta model específico `Vehicle` | **🔴 CRÍTICA** | `prisma/schema` |
| 34 | Placa do Veículo | ✅ | ⚠️ | Em Asset.code, falta campo `placa` específico | ALTA | `prisma/schema` |
| 35 | Chassi e Motor | ✅ | ⚠️ | Em Asset.serialNumber, falta campos específicos | MÉDIA | `prisma/schema` |
| 36 | Status do Veículo | ⚠️ | ⚠️ | Asset.status existe (IN_STOCK, IN_USE, MAINTENANCE), falta BLOQUEADO, AGUARDANDO_DOCUMENTO | ALTA | `prisma/schema` |
| 37 | Histórico de Manutenção | ✅ | ✅ | Asset.maintenances | - | `src/modules/assets` |
| 38 | Seguro do Veículo | ⚠️ | ⚠️ | Sem model específico, falta campo `warrantyUntil` → `seguroVencimentoEm` | MÉDIA | `prisma/schema` |
| 39 | Documentação do Veículo | ❌ | ❌ | Falta model `Document` para rastrear vencimentos | MÉDIA | `prisma/schema, src/modules` |
| 40 | KM do Veículo | ✅ | ⚠️ | Asset.location, falta campo específico de km | MÉDIA | `prisma/schema` |
| **MOTORISTAS E COLABORADORES** |
| 41 | **Cadastro de Motoristas** | 🔴 ❌ | ❌ | Falta model `Driver` completo | **🔴 CRÍTICA** | `prisma/schema, src/modules` |
| 42 | **CNH (Carteira Habilitação)** | 🔴 ❌ | ❌ | Falta campos CNH, vencimento, categoria | **🔴 CRÍTICA** | `prisma/schema` |
| 43 | **CPF do Motorista** | 🔴 ❌ | ❌ | Falta campo CPF | **🔴 CRÍTICA** | `prisma/schema` |
| 44 | **Status do Motorista** | 🔴 ❌ | ❌ | Falta model com status: DISPONIVEL, EM_SERVICO, BLOQUEADO, DOCUMENTO_VENCIDO | **🔴 CRÍTICA** | `prisma/schema` |
| 45 | Histórico de Motorista | ❌ | ❌ | Sem rastreamento de alterações | BAIXA | `src/modules/drivers` |
| **EXECUCAO E COMPROVANTES** |
| 46 | Upload de Fotos | ✅ | ✅ | Attachment.category = BEFORE/AFTER | - | `src/modules/service-orders` |
| 47 | **Comprovante Obrigatório** | 🔴 ❌ | ❌ | Validar se tipo de serviço exige evidência | ALTA | `src/modules/service-orders` |
| 48 | Assinatura Digital | ⚠️ | ⚠️ | Attachment.category = SIGNATURE, falta fluxo UI | MÉDIA | `src/modules/service-orders` |
| 49 | Geolocalização | ⚠️ | ⚠️ | Model ServiceOrderGeoLocation existe, sem integração com UI | BAIXA | `src/modules/service-orders` |
| **MEDICAO MENSAL** |
| 50 | **Modelo de Medição** | 🔴 ❌ | ❌ | Falta model `Measurement` | **🔴 CRÍTICA** | `prisma/schema` |
| 51 | **Items de Medição** | 🔴 ❌ | ❌ | Falta model `MeasurementItem` | **🔴 CRÍTICA** | `prisma/schema` |
| 52 | **Status de Medição** | 🔴 ❌ | ❌ | Falta enum: EM_PREPARACAO, ENVIADA, EM_ANALISE, APROVADA, APROVADA_PARCIALMENTE, REJEITADA, FATURADA, RECEBIDA | **🔴 CRÍTICA** | `prisma/schema` |
| 53 | **Criar Medição** | 🔴 ❌ | ❌ | Endpoint POST `/api/measurements` | **🔴 CRÍTICA** | `src/modules/measurements` |
| 54 | **Enviar para AMAGGI** | 🔴 ❌ | ❌ | Endpoint POST `/api/measurements/:id/send` | **🔴 CRÍTICA** | `src/modules/measurements` |
| 55 | **AMAGGI Aprovar Total** | 🔴 ❌ | ❌ | Endpoint POST `/api/measurements/:id/approve` | **🔴 CRÍTICA** | `src/modules/measurements` |
| 56 | **AMAGGI Aprovar Parcial** | 🔴 ❌ | ❌ | Endpoint POST `/api/measurements/:id/approve-partial` | **🔴 CRÍTICA** | `src/modules/measurements` |
| 57 | **AMAGGI Rejeitar** | 🔴 ❌ | ❌ | Endpoint POST `/api/measurements/:id/reject` | **🔴 CRÍTICA** | `src/modules/measurements` |
| 58 | **Gerar Fatura da Medição** | 🔴 ❌ | ❌ | Endpoint POST `/api/measurements/:id/invoice` | **🔴 CRÍTICA** | `src/modules/measurements` |
| **GLOSAS** |
| 59 | **Modelo de Glosa** | 🔴 ❌ | ❌ | Falta model `Gloss` | **ALTA** | `prisma/schema` |
| 60 | **Registrar Glosa** | 🔴 ❌ | ❌ | Endpoint POST `/api/gloss` | **ALTA** | `src/modules/gloss` |
| 61 | **Motivo da Glosa** | 🔴 ❌ | ❌ | Campo para explicar por que foi rejeitado parcialmente | **ALTA** | `prisma/schema` |
| 62 | **Valor Glosado** | 🔴 ❌ | ❌ | Cálculo: valorCobrado - valorAprovado | **ALTA** | `src/modules/gloss` |
| **FATURAMENTO** |
| 63 | Criar Invoice | ✅ | ⚠️ | Funciona, mas falta validação de "OS deve estar validada" | ALTA | `src/modules/invoices` |
| 64 | Status de Invoice | ✅ | ✅ | DRAFT, ISSUED, CANCELED | - | `src/modules/invoices` |
| 65 | Valores de Invoice | ✅ | ✅ | Bruto, desconto, imposto, líquido | - | `src/modules/invoices` |
| 66 | NFS-e Automática | ✅ | ✅ | CRON job emite NFS-e se configurado | - | `src/modules/nfse` |
| 67 | Cancelamento de Invoice | ✅ | ✅ | - | - | `src/modules/invoices` |
| **CUSTOS** |
| 68 | **Modelo de Custos** | 🔴 ❌ | ❌ | Falta model `Cost` | **ALTA** | `prisma/schema` |
| 69 | **Registrar Custo** | 🔴 ❌ | ❌ | Endpoint POST `/api/costs` | **ALTA** | `src/modules/costs` |
| 70 | **Custo por OS** | 🔴 ❌ | ❌ | Relacionar custos a Service Order | **ALTA** | `prisma/schema` |
| 71 | **Custo por Contrato** | 🔴 ❌ | ❌ | Agregação de custos das OS do contrato | **ALTA** | `src/modules/costs` |
| 72 | **Custo por Veículo** | 🔴 ❌ | ❌ | Agregação de custos quando veículo foi escalonado | **ALTA** | `src/modules/costs` |
| 73 | **Custo por Motorista** | 🔴 ❌ | ❌ | Agregação de custos quando motorista foi escalonado | **ALTA** | `src/modules/costs` |
| **LUCRO** |
| 74 | **Lucro por OS** | 🔴 ❌ | ❌ | Cálculo: valorFaturado - custosDirectos | **ALTA** | `src/modules/service-orders` |
| 75 | **Lucro por Contrato** | 🔴 ❌ | ❌ | Soma de lucro de todas as OS do contrato | **ALTA** | `src/modules/reports` |
| 76 | **Lucro por Veículo** | 🔴 ❌ | ❌ | Soma de lucro de todas as OS escalonadas para veículo | **ALTA** | `src/modules/reports` |
| 77 | **Lucro por Motorista** | 🔴 ❌ | ❌ | Soma de lucro de todas as OS escalonadas para motorista | **ALTA** | `src/modules/reports` |
| **MANUTENCAO DE VEICULOS** |
| 78 | **Modelo de Manutenção** | ⚠️ | ⚠️ | AssetMaintenance existe, mas falta model `MaintenanceOrder` separado para Vehicle | MÉDIA | `prisma/schema, src/modules` |
| 79 | **Agendar Manutenção** | ⚠️ | ⚠️ | Endpoint existe em assets, falta integração com Vehicle | MÉDIA | `src/modules/maintenance` |
| 80 | **Status de Manutenção** | ⚠️ | ⚠️ | AssetMaintenance.status: SCHEDULED, IN_PROGRESS, COMPLETED, CANCELED | - | `prisma/schema` |
| 81 | **Bloqueio de Agendamento** | 🔴 ❌ | ❌ | Não permitir agendar veículo em manutenção | **ALTA** | `src/modules/schedules` |
| **ABASTECIMENTO** |
| 82 | **Modelo de Abastecimento** | 🔴 ❌ | ❌ | Falta model `FuelRecord` | MÉDIA | `prisma/schema` |
| 83 | **Registrar Abastecimento** | 🔴 ❌ | ❌ | Endpoint POST `/api/fuel` | MÉDIA | `src/modules/fuel` |
| 84 | **Consumo por Veículo** | 🔴 ❌ | ❌ | Relatório de litros/mês | MÉDIA | `src/modules/fuel` |
| 85 | **Custo de Combustível** | 🔴 ❌ | ❌ | Integração com model `Cost` | MÉDIA | `src/modules/fuel` |
| **DOCUMENTOS E COMPLIANCE** |
| 86 | **Modelo de Documentos** | 🔴 ❌ | ❌ | Falta model `Document` para rastrear vencimentos | MÉDIA | `prisma/schema` |
| 87 | **Upload de Documentos** | 🔴 ❌ | ❌ | Endpoint para CNH, CRLV, Seguro, Revisão | MÉDIA | `src/modules/documents` |
| 88 | **Validação de Vencimento** | 🔴 ❌ | ❌ | Alertas se CNH/CRLV/Seguro vencerem | MÉDIA | `src/modules/documents` |
| **OCORRENCIAS** |
| 89 | **Modelo de Ocorrências** | 🔴 ❌ | ❌ | Falta model `Occurrence` | BAIXA | `prisma/schema` |
| 90 | **Registrar Ocorrência** | 🔴 ❌ | ❌ | Endpoint POST `/api/occurrences` | BAIXA | `src/modules/occurrences` |
| 91 | **Tipos de Ocorrência** | 🔴 ❌ | ❌ | ACIDENTE, AVARIA, ATRASO, PROBLEMA_CLIENTE | BAIXA | `prisma/schema` |
| **NFSE** |
| 92 | Emissão de NFS-e | ✅ | ✅ | Completo com SEFAZ | - | `src/modules/nfse` |
| 93 | Assinatura Digital | ✅ | ✅ | Certificado A1 com xml-crypto | - | `src/modules/nfse` |
| 94 | Validação Fiscal | ✅ | ✅ | CPF/CNPJ, LC 116, ISS, retenções | - | `src/modules/nfse` |
| 95 | Cancelamento de NFS-e | ✅ | ✅ | - | - | `src/modules/nfse` |
| **RELATORIOS** |
| 96 | Dashboard Geral | ⚠️ | ⚠️ | Muito básico, faltam KPIs | MÉDIA | `src/modules/dashboard` |
| 97 | Relatório de OS por Período | ⚠️ | ⚠️ | Endpoint existe, falta UI | MÉDIA | `src/modules/reports` |
| 98 | Relatório de Custos | ⚠️ | ⚠️ | Endpoint existe, falta UI | MÉDIA | `src/modules/reports` |
| 99 | **Relatório de Lucro por Contrato** | 🔴 ❌ | ❌ | Endpoint + UI | MÉDIA | `src/modules/reports` |
| 100 | **Relatório de Lucro por Veículo** | 🔴 ❌ | ❌ | Endpoint + UI | MÉDIA | `src/modules/reports` |
| 101 | **Relatório de Lucro por Motorista** | 🔴 ❌ | ❌ | Endpoint + UI | MÉDIA | `src/modules/reports` |
| 102 | **Relatório de Glosas** | 🔴 ❌ | ❌ | Listar glosas por período | ALTA | `src/modules/reports` |
| 103 | **Fluxo de Caixa** | 🔴 ❌ | ❌ | Receita - Custos por mês | MÉDIA | `src/modules/reports` |
| **AUDITORIA** |
| 104 | Audit Log | ✅ | ✅ | Completo com antes/depois | - | `src/modules/audit` |
| 105 | Histórico de Login | ✅ | ✅ | - | - | `src/modules/auth` |
| 106 | Rastreamento de Mudanças | ✅ | ✅ | - | - | `src/modules/audit` |
| **FRONTEND - PAGINAS** |
| 107 | Dashboard | ✅ | ⚠️ | Muito básico | MÉDIA | `frontend/src/features/dashboard` |
| 108 | Tela de Clientes | ✅ | ✅ | - | - | `frontend/src/features/clients` |
| 109 | **Tela de Unidades do Cliente** | 🔴 ❌ | ❌ | Nova tela para cadastrar unidades AMAGGI | **ALTA** | `frontend/src/features/clients` |
| 110 | Tela de Contratos | ✅ | ⚠️ | Falta CRUD de Serviços Contratados | ALTA | `frontend/src/features/contracts` |
| 111 | Tela de OS | ✅ | ⚠️ | Falta botão Validar/Rejeitar | ALTA | `frontend/src/features/service-orders` |
| 112 | **Tela de Validação de OS** | 🔴 ❌ | ❌ | Nova tela para validar/rejeitar com motivo | **ALTA** | `frontend/src/features/service-orders` |
| 113 | Tela de Agendamento | ✅ | ⚠️ | Sem validação visual de conflitos | ALTA | `frontend/src/features/schedules` |
| 114 | **Tela de Veículos** | 🔴 ❌ | ❌ | Nova tela para CRUD de veículos | **ALTA** | `frontend/src/features/vehicles` |
| 115 | **Tela de Motoristas** | 🔴 ❌ | ❌ | Nova tela para CRUD de motoristas | **ALTA** | `frontend/src/features/drivers` |
| 116 | Tela de Invoices | ✅ | ✅ | - | - | `frontend/src/features/invoices` |
| 117 | **Tela de Medições** | 🔴 ❌ | ❌ | Nova tela para criar/listar medições | **ALTA** | `frontend/src/features/measurements` |
| 118 | **Tela de Aprovação de Medições** | 🔴 ❌ | ❌ | Nova tela para AMAGGI aprovar | **ALTA** | `frontend/src/features/measurements` |
| 119 | **Tela de Glosas** | 🔴 ❌ | ❌ | Nova tela para registrar glosas | **ALTA** | `frontend/src/features/gloss` |
| 120 | **Tela de Custos** | 🔴 ❌ | ❌ | Nova tela para registrar custos | **ALTA** | `frontend/src/features/costs` |
| 121 | **Tela de Relatórios Financeiros** | 🔴 ❌ | ❌ | Lucro por contrato, veículo, motorista | **ALTA** | `frontend/src/features/reports` |
| 122 | Tela de Auditoria | ✅ | ✅ | - | - | `frontend/src/features/audit` |
| 123 | NFS-e | ✅ | ✅ | - | - | `frontend/src/features/nfse` |

---

## 📊 RESUMO QUANTITATIVO

| Categoria | Total | Implementado ✅ | Parcial ⚠️ | Falta ❌ |
|-----------|-------|-----------------|-----------|----------|
| **Estrutura Dados** | 30 | 15 | 8 | 7 |
| **Regras de Negócio** | 20 | 5 | 5 | 10 |
| **Endpoints Backend** | 60 | 25 | 15 | 20 |
| **Telas Frontend** | 30 | 12 | 5 | 13 |
| **Total** | **140** | **57 (41%)** | **33 (24%)** | **50 (36%)** |

---

## 🎯 DEPENDÊNCIAS CRÍTICAS

```
Para completar a solução Cisne:

1️⃣ ContractService
   └─ Sem isso, não consegue definir o quê medir

2️⃣ Vehicle + Driver (modelos separados)
   └─ Sem isso, não consegue validar agendamentos

3️⃣ Medição Mensal (model + endpoints)
   └─ Depende de: ContractService, Vehicle, Driver
   └─ Necessário para: faturamento controlado

4️⃣ Validação de OS
   └─ Necessário para: medição mensal (saber quais OS contar)

5️⃣ Custos (model + endpoints)
   └─ Depende de: Service Orders
   └─ Necessário para: cálculo de lucro

6️⃣ Glosas (model + endpoints)
   └─ Depende de: Medição, Custos
   └─ Necessário para: aprovação parcial de medição
```

---

## 📅 SEQUENCIA RECOMENDADA DE IMPLEMENTACAO

### SEMANA 1-2: BANCO DE DADOS + VALIDACOES BASICAS
```
1. ClientUnit model
2. ContractService model
3. Measurement + MeasurementItem models
4. Gloss model
5. Adicionar campos a ServiceOrder (actualStartTime, actualEndTime, costValue, validatedAt, validatedById)
6. Vehicle model (separado de Asset)
7. Driver model
8. Adicionar status a Vehicle/Driver
9. Adicionar driverId a Schedule
10. Migrations seguras para todos
```

### SEMANA 2-3: ENDPOINTS CRÍTICOS
```
1. Contrato: POST /activate, POST /finish, POST /services, GET /services
2. Service Order: POST /:id/validate, POST /:id/reject, PUT /:id/cost
3. Medição: GET, POST, GET /:id, POST /:id/send, POST /:id/approve, POST /:id/approve-partial, POST /:id/reject, POST /:id/invoice
4. Glosa: GET, POST, GET /:id, PUT /:id
5. Validação de negócio: guard de contrato ativo, guard de veículo em manutenção, guard de motorista com doc vencido
```

### SEMANA 3-4: TELAS FRONTEND
```
1. Tela de Validação de OS
2. Tela de Medições (criar, listar, enviar)
3. Tela de Aprovação de Medições (AMAGGI)
4. Tela de Glosas
5. Tela de Veículos (CRUD)
6. Tela de Motoristas (CRUD)
```

### SEMANA 5: CUSTOS E LUCRO
```
1. Cost model
2. Endpoints de custos
3. Cálculo de lucro por OS
4. Relatórios de lucro por contrato/veículo/motorista
5. Telas de custos e relatórios
```

### SEMANA 6+: OPERACIONAL (Nice to have)
```
1. Manutenção de veículos
2. Abastecimento
3. Documentos
4. Ocorrências
5. Dashboard avançado
```

---

## ✅ CHECKLIST DE IMPLEMENTACAO

- [ ] **Semana 1:** Todos os models criados
- [ ] **Semana 1:** Todas as migrations criadas e testadas
- [ ] **Semana 2:** Todos os endpoints críticos funcionando
- [ ] **Semana 2:** Todas as validações de negócio implementadas
- [ ] **Semana 3:** Telas frontend principais criadas
- [ ] **Semana 3:** Fluxo completo testado (contrato → medição → faturamento)
- [ ] **Semana 4:** Testes E2E passing
- [ ] **Semana 5:** Relatórios funcionando
- [ ] **Semana 5:** Documentação completa
- [ ] **Semana 6:** Testes de carga / performance
- [ ] **Semana 6:** Deploy em staging
- [ ] **Semana 7:** Deploy em produção

---

**FIM DA TABELA**

Próximo passo: Iniciar implementação da FASE 1 - Complementação Essencial
