import { ContractStatus, Priority } from '@prisma/client';

export function makeVehicle(overrides: Record<string, unknown> = {}) {
  return {
    id: 'vehicle-1',
    placa: 'ABC1D23',
    chassi: '9BWZZZ377VT004251',
    motor: 'X123',
    cor: 'Branco',
    anoFabricacao: 2024,
    anoModelo: 2024,
    km: 12500,
    status: 'DISPONIVEL',
    ultimaManutencao: null,
    proximaManutencao: null,
    seguroVencimentoEm: null,
    ipvaVencimentoEm: null,
    ativo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides
  };
}

export function makeDriver(overrides: Record<string, unknown> = {}) {
  return {
    id: 'driver-1',
    nome: 'Joao Silva',
    email: 'joao@test.local',
    telefone: '65999990000',
    cpf: '12345678901',
    cnh: '12345678901',
    cnhVencimentoEm: new Date('2030-12-31'),
    categoriaCnh: 'B',
    status: 'DISPONIVEL',
    dataContratacao: new Date('2024-01-01'),
    endereco: 'Rua A',
    observacoes: null,
    ativo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides
  };
}

export function makeCost(overrides: Record<string, unknown> = {}) {
  return {
    id: 'cost-1',
    serviceOrderId: 'so-1',
    contractId: 'contract-1',
    vehicleId: 'vehicle-1',
    driverId: 'driver-1',
    tipo: 'MANUTENCAO',
    descricao: 'Troca de oleo',
    valor: 150,
    dataCusto: new Date(),
    metadadosJson: null,
    createdAt: new Date(),
    ...overrides
  };
}

export function makeContract(overrides: Record<string, unknown> = {}) {
  return {
    id: 'contract-1',
    clientId: 'client-1',
    slaId: 'sla-1',
    clientUnitId: null,
    code: 'CTR-001',
    title: 'Contrato de Servicos',
    status: ContractStatus.DRAFT,
    startDate: new Date('2024-01-01'),
    endDate: null,
    serviceScope: 'Scope',
    monthlyQuota: 10,
    billingFrequency: 'MONTHLY',
    billingDayOfMonth: 10,
    billingMonth: null,
    monthlyValue: 1000,
    nextBillingDate: null,
    lastBilledAt: null,
    generateNfse: false,
    generateBoleto: false,
    defaultTechnicianId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeContractService(overrides: Record<string, unknown> = {}) {
  return {
    id: 'contract-service-1',
    contractId: 'contract-1',
    serviceTypeId: 'service-type-1',
    precoCobrado: 250,
    unidade: 'HORA',
    quantidade: 2,
    observacoes: null,
    ativo: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeGloss(overrides: Record<string, unknown> = {}) {
  return {
    id: 'gloss-1',
    measurementId: 'measurement-1',
    serviceOrderId: 'so-1',
    valorCobrado: 500,
    valorAprovado: 450,
    motivo: 'Cobranca indevida',
    dataCriacao: new Date(),
    dataAprovacao: null,
    status: 'PENDENTE',
    createdAt: new Date(),
    ...overrides
  };
}

export function makeMeasurement(overrides: Record<string, unknown> = {}) {
  return {
    id: 'measurement-1',
    contractId: 'contract-1',
    clientUnitId: null,
    mesPreparo: new Date('2024-02-01'),
    mesReferencia: new Date('2024-02-01'),
    dataInicio: new Date('2024-02-01'),
    dataFim: new Date('2024-02-28'),
    status: 'EM_PREPARACAO',
    valorTotal: 1000,
    valorAprovado: null,
    motivoRejeicao: null,
    dataEnvio: null,
    dataAprovacao: null,
    dataRejeicao: null,
    observacoes: null,
    contract: makeContract(),
    clientUnit: null,
    items: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeServiceOrderForMeasurement(overrides: Record<string, unknown> = {}) {
  return {
    id: 'so-1',
    orderNumber: 1001,
    estimatedValue: 1000,
    completedAt: new Date('2024-02-10'),
    status: 'COMPLETED',
    contractId: 'contract-1',
    ...overrides
  };
}

export function makeServiceType(overrides: Record<string, unknown> = {}) {
  return {
    id: 'service-type-1',
    name: 'Servico 1',
    code: 'SERVICO_1',
    description: 'Servico teste',
    ...overrides
  };
}

