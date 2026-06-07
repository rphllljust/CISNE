export type InvoiceDocumentType = 'NFS-e' | 'NF-e' | 'CT-e' | 'MDF-e' | 'Recibo/Fatura';

export type InvoiceFiscalStatus =
  | 'DRAFT'
  | 'PENDING'
  | 'WAITING_AUTHORIZATION'
  | 'AUTHORIZED'
  | 'ISSUED'
  | 'REJECTED'
  | 'CANCELED'
  | 'CORRECTED';

export type InvoiceFinancialStatus = 'OPEN' | 'PAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'CANCELED';

export type InvoicePaymentMethod = 'PIX' | 'BOLETO' | 'TRANSFERENCIA' | 'DINHEIRO' | 'CARTAO' | 'OUTRO';

export type InvoiceTabKey =
  | 'geral'
  | 'emitente'
  | 'tomador'
  | 'servico'
  | 'itens'
  | 'impostos'
  | 'financeiro'
  | 'anexos'
  | 'historico'
  | 'integracao';

export interface InvoiceItemDraft {
  id: string;
  description: string;
  code: string;
  type: string;
  quantity: string;
  unit: string;
  unitValue: string;
  discount: string;
  addition: string;
  observation: string;
}

export interface InvoiceAttachmentDraft {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: 'XML' | 'PDF' | 'CONTRACT' | 'OS' | 'PAYMENT' | 'DELIVERY' | 'CUSTOMER_AUTHORIZATION' | 'CANCELLATION' | 'OTHER';
}

export interface InvoiceHistoryItem {
  id: string;
  title: string;
  detail: string;
  at: string;
}

export interface InvoiceDraftState {
  general: {
    documentType: InvoiceDocumentType;
    series: string;
    issueDate: string;
    competenceDate: string;
    natureOfOperation: string;
    purpose: string;
    serviceOrderId: string;
    clientId: string;
    contractId: string;
    responsibleId: string;
    invoiceStatus: InvoiceFiscalStatus;
    internalNotes: string;
    externalReference: string;
  };
  issuer: {
    companyName: string;
    taxId: string;
    municipalRegistration: string;
    stateRegistration: string;
    address: string;
    city: string;
    state: string;
    zipCode: string;
    phone: string;
    email: string;
    taxRegime: string;
    certificate: string;
  };
  recipient: {
    name: string;
    taxId: string;
    municipalRegistration: string;
    stateRegistration: string;
    phone: string;
    email: string;
    address: string;
    number: string;
    district: string;
    city: string;
    state: string;
    zipCode: string;
    contactPerson: string;
    notificationEmail: string;
  };
  service: {
    sector: string;
    serviceType: string;
    description: string;
    municipalCode: string;
    cnae: string;
    cfop: string;
    ncm: string;
    unit: string;
    quantity: string;
    unitValue: string;
    totalValue: string;
    serviceLocationCity: string;
    serviceLocationState: string;
    observations: string;
    transportType: string;
    transportOrigin: string;
    transportDestination: string;
    rentalItem: string;
    rentalStartDate: string;
    rentalEndDate: string;
    rentalDailyValue: string;
    rentalMonthlyValue: string;
  };
  taxes: {
    iss: string;
    icms: string;
    pis: string;
    cofins: string;
    irrf: string;
    csll: string;
    inss: string;
    other: string;
    aliquota: string;
    baseCalculation: string;
    taxValue: string;
    withheldValue: string;
    liquidValue: string;
  };
  finance: {
    grossValue: string;
    discountValue: string;
    additionValue: string;
    taxValue: string;
    retentionsValue: string;
    netValue: string;
    paymentCondition: string;
    paymentMethod: InvoicePaymentMethod;
    dueDate: string;
    bankAccount: string;
    status: InvoiceFinancialStatus;
    notes: string;
  };
  integration: {
    environment: 'Homologacao' | 'Producao';
    certificate: string;
    tokenOrApiKey: string;
    cityCode: string;
    municipalRegistration: string;
    stateRegistration: string;
    batchNumber: string;
    protocol: string;
    verificationCode: string;
    accessKey: string;
    returnMessage: string;
    xmlUrl: string;
    pdfUrl: string;
  };
  items: InvoiceItemDraft[];
  attachments: InvoiceAttachmentDraft[];
  history: InvoiceHistoryItem[];
}

export const companyProfile = {
  companyName: 'Cisne Rondonia Comercio e Servicos LTDA',
  taxId: '11.897.171/0001-81',
  municipalRegistration: '00000000',
  stateRegistration: 'ISENTO',
  address: 'Porto Velho - RO',
  city: 'Porto Velho',
  state: 'RO',
  zipCode: '76800-000',
  phone: '(69) 0000-0000',
  email: 'fiscal@cisne.local',
  taxRegime: 'Simples Nacional',
  certificate: 'A1 - Preparado para integracao futura'
} as const;

export const INVOICE_DRAFT_STORAGE_KEY = 'oms.invoices.draft.v1';

export const documentTypeOptions: Array<{ value: InvoiceDocumentType; label: string }> = [
  { value: 'NFS-e', label: 'NFS-e' },
  { value: 'NF-e', label: 'NF-e' },
  { value: 'CT-e', label: 'CT-e' },
  { value: 'MDF-e', label: 'MDF-e' },
  { value: 'Recibo/Fatura', label: 'Recibo/Fatura' }
];

export const paymentMethodOptions: Array<{ value: InvoicePaymentMethod; label: string }> = [
  { value: 'PIX', label: 'Pix' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'TRANSFERENCIA', label: 'Transferencia' },
  { value: 'DINHEIRO', label: 'Dinheiro' },
  { value: 'CARTAO', label: 'Cartao' },
  { value: 'OUTRO', label: 'Outro' }
];

export const fiscalStatusOptions: Array<{ value: InvoiceFiscalStatus; label: string }> = [
  { value: 'DRAFT', label: 'Rascunho' },
  { value: 'PENDING', label: 'Pendente' },
  { value: 'WAITING_AUTHORIZATION', label: 'Aguardando autorizacao' },
  { value: 'AUTHORIZED', label: 'Autorizada' },
  { value: 'ISSUED', label: 'Emitida' },
  { value: 'REJECTED', label: 'Rejeitada' },
  { value: 'CANCELED', label: 'Cancelada' },
  { value: 'CORRECTED', label: 'Corrigida' }
];

export const financialStatusOptions: Array<{ value: InvoiceFinancialStatus; label: string }> = [
  { value: 'OPEN', label: 'Em aberto' },
  { value: 'PAID', label: 'Pago' },
  { value: 'PARTIALLY_PAID', label: 'Parcialmente pago' },
  { value: 'OVERDUE', label: 'Vencido' },
  { value: 'CANCELED', label: 'Cancelado' }
];

export const sectorOptions = [
  { value: 'LOCAÇÃO E ALUGUEL', label: 'Locacao e Aluguel' },
  { value: 'TRANSPORTES E LOGISTICA', label: 'Transportes e Logistica' },
  { value: 'NAVEGAÇÃO DE APOIO MARÍTIMO', label: 'Navegacao de Apoio Maritimo' }
];

export const transportServiceOptions = [
  { value: 'Locacao de maquina', label: 'Locacao de maquina' },
  { value: 'Locacao de equipamento', label: 'Locacao de equipamento' },
  { value: 'Locacao de automovel sem condutor', label: 'Locacao de automovel sem condutor' },
  { value: 'Transporte municipal de cargas', label: 'Transporte municipal de cargas' },
  { value: 'Transporte intermunicipal de cargas', label: 'Transporte intermunicipal de cargas' },
  { value: 'Apoio logistico', label: 'Apoio logistico' },
  { value: 'Apoio maritimo', label: 'Apoio maritimo' },
  { value: 'Apoio operacional', label: 'Apoio operacional' }
];

export const attachmentCategoryOptions = [
  { value: 'XML', label: 'XML' },
  { value: 'PDF', label: 'PDF' },
  { value: 'CONTRACT', label: 'Contrato' },
  { value: 'OS', label: 'Ordem de Servico' },
  { value: 'PAYMENT', label: 'Comprovante de pagamento' },
  { value: 'DELIVERY', label: 'Comprovante de entrega' },
  { value: 'CUSTOMER_AUTHORIZATION', label: 'Autorizacao do cliente' },
  { value: 'CANCELLATION', label: 'Carta de cancelamento' },
  { value: 'OTHER', label: 'Outro' }
];

export function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `draft-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export function formatCurrencyBRL(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function formatDateTimeBR(value: string | Date | null | undefined): string {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(date);
}

export function formatDateInput(value = new Date()): string {
  return value.toISOString().slice(0, 10);
}

export function formatMonthInput(value = new Date()): string {
  return value.toISOString().slice(0, 7);
}

export function parseMoney(value: string): number {
  const normalized = value.replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatMoneyInput(value: number): string {
  return Number.isFinite(value) ? value.toFixed(2) : '0.00';
}

export function createEmptyInvoiceDraft(): InvoiceDraftState {
  const today = formatDateInput();
  const month = formatMonthInput();

  return {
    general: {
      documentType: 'NFS-e',
      series: 'NFS',
      issueDate: today,
      competenceDate: month,
      natureOfOperation: 'Prestacao de servicos',
      purpose: 'Normal',
      serviceOrderId: '',
      clientId: '',
      contractId: '',
      responsibleId: '',
      invoiceStatus: 'DRAFT',
      internalNotes: '',
      externalReference: ''
    },
    issuer: {
      companyName: companyProfile.companyName,
      taxId: companyProfile.taxId,
      municipalRegistration: companyProfile.municipalRegistration,
      stateRegistration: companyProfile.stateRegistration,
      address: companyProfile.address,
      city: companyProfile.city,
      state: companyProfile.state,
      zipCode: companyProfile.zipCode,
      phone: companyProfile.phone,
      email: companyProfile.email,
      taxRegime: companyProfile.taxRegime,
      certificate: companyProfile.certificate
    },
    recipient: {
      name: '',
      taxId: '',
      municipalRegistration: '',
      stateRegistration: '',
      phone: '',
      email: '',
      address: '',
      number: '',
      district: '',
      city: '',
      state: '',
      zipCode: '',
      contactPerson: '',
      notificationEmail: ''
    },
    service: {
      sector: 'LOCAÇÃO E ALUGUEL',
      serviceType: 'Locacao de equipamento',
      description: '',
      municipalCode: '',
      cnae: '',
      cfop: '',
      ncm: '',
      unit: 'UN',
      quantity: '1',
      unitValue: '0.00',
      totalValue: '0.00',
      serviceLocationCity: companyProfile.city,
      serviceLocationState: companyProfile.state,
      observations: '',
      transportType: '',
      transportOrigin: '',
      transportDestination: '',
      rentalItem: '',
      rentalStartDate: today,
      rentalEndDate: today,
      rentalDailyValue: '0.00',
      rentalMonthlyValue: '0.00'
    },
    taxes: {
      iss: '0.00',
      icms: '0.00',
      pis: '0.00',
      cofins: '0.00',
      irrf: '0.00',
      csll: '0.00',
      inss: '0.00',
      other: '0.00',
      aliquota: '0.00',
      baseCalculation: '0.00',
      taxValue: '0.00',
      withheldValue: '0.00',
      liquidValue: '0.00'
    },
    finance: {
      grossValue: '0.00',
      discountValue: '0.00',
      additionValue: '0.00',
      taxValue: '0.00',
      retentionsValue: '0.00',
      netValue: '0.00',
      paymentCondition: 'A vista',
      paymentMethod: 'PIX',
      dueDate: today,
      bankAccount: '',
      status: 'OPEN',
      notes: ''
    },
    integration: {
      environment: 'Homologacao',
      certificate: 'A1',
      tokenOrApiKey: '',
      cityCode: '',
      municipalRegistration: companyProfile.municipalRegistration,
      stateRegistration: companyProfile.stateRegistration,
      batchNumber: '',
      protocol: '',
      verificationCode: '',
      accessKey: '',
      returnMessage: '',
      xmlUrl: '',
      pdfUrl: ''
    },
    items: [
      {
        id: createId(),
        description: '',
        code: '',
        type: '',
        quantity: '1',
        unit: 'UN',
        unitValue: '0.00',
        discount: '0.00',
        addition: '0.00',
        observation: ''
      }
    ],
    attachments: [],
    history: [
      {
        id: createId(),
        title: 'Rascunho inicializado',
        detail: 'O editor foi carregado com o rascunho inicial da nota.',
        at: new Date().toISOString()
      }
    ]
  };
}

export function computeInvoiceNetValue(
  grossValue: number,
  discountValue: number,
  additionValue: number,
  taxValue: number,
  retentionsValue: number
): number {
  return grossValue - discountValue + additionValue + taxValue - retentionsValue;
}
