export interface PlatformSettingSeed {
  section: string;
  key: string;
  value: unknown;
  isSensitive?: boolean;
  isCritical?: boolean;
}

export interface ReferenceDataSeed {
  code: string;
  name: string;
  module: string;
  items: string[];
}

export interface IntegrationSeed {
  code: string;
  name: string;
  provider: string;
  environment: string;
  status: string;
}

export const DEFAULT_COMPANY_SETTING = {
  legalName: 'Cisne Rondônia Comércio e Serviços LTDA',
  tradeName: 'Cisne Rondônia',
  taxId: '11.897.171/0001-81',
  stateRegistration: '',
  municipalRegistration: '',
  street: '',
  number: '',
  district: '',
  city: 'Porto Velho',
  state: 'RO',
  zipCode: '',
  phone: '',
  email: '',
  website: '',
  legalResponsible: '',
  logoUrl: '',
  notes: ''
};

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettingSeed[] = [
  {
    section: 'general',
    key: 'platformName',
    value: 'Operations Management Platform',
    isCritical: true
  },
  { section: 'general', key: 'systemShortName', value: 'OMS', isCritical: true },
  { section: 'general', key: 'defaultLanguage', value: 'pt-BR' },
  { section: 'general', key: 'timezone', value: 'America/Cuiaba', isCritical: true },
  { section: 'general', key: 'dateFormat', value: 'DD/MM/YYYY' },
  { section: 'general', key: 'currencyFormat', value: 'BRL' },
  { section: 'general', key: 'defaultCountry', value: 'Brasil' },
  { section: 'general', key: 'defaultState', value: 'RO' },
  { section: 'general', key: 'defaultCity', value: 'Porto Velho' },
  { section: 'general', key: 'visualTheme', value: 'system' },
  { section: 'general', key: 'systemLogoUrl', value: '' },
  { section: 'general', key: 'companyLogoUrl', value: '' },
  { section: 'general', key: 'defaultSenderEmail', value: 'no-reply@cisne-rondonia.com.br' },
  { section: 'general', key: 'supportPhone', value: '+55 (69) 0000-0000' },
  { section: 'general', key: 'defaultSystemMessage', value: 'Configuracoes padrao da plataforma aplicadas.' },
  { section: 'general', key: 'platformStatus', value: 'ATIVA', isCritical: true },
  { section: 'operational', key: 'allowManualCodeCreation', value: false },
  { section: 'operational', key: 'autoGenerateCodes', value: true },
  { section: 'operational', key: 'defaultServiceOrderPrefix', value: 'OS' },
  { section: 'operational', key: 'defaultAssetPrefix', value: 'PAT' },
  { section: 'operational', key: 'defaultSupplierPrefix', value: 'FOR' },
  { section: 'operational', key: 'defaultContractPrefix', value: 'CTR' },
  { section: 'operational', key: 'allowDeleteWithHistory', value: false },
  { section: 'operational', key: 'requireCancellationReason', value: true, isCritical: true },
  { section: 'operational', key: 'requireResponsibleInCriticalOps', value: true },
  { section: 'operational', key: 'requireIrreversibleActionConfirmation', value: true, isCritical: true },
  { section: 'operational', key: 'allowDuplicateRecords', value: true },
  { section: 'operational', key: 'allowAttachments', value: true },
  { section: 'operational', key: 'allowInternalComments', value: true },
  { section: 'operational', key: 'allowManualStatusChanges', value: true },
  { section: 'operational', key: 'blockEditingAfterCompletion', value: true },
  { section: 'operational', key: 'defaultItemsPerPage', value: 20 },
  { section: 'operational', key: 'defaultAfterLoginPage', value: '/dashboard' },
  { section: 'serviceOrder', key: 'prefix', value: 'OS' },
  { section: 'serviceOrder', key: 'autoNumbering', value: true, isCritical: true },
  { section: 'serviceOrder', key: 'defaultStatus', value: 'ABERTA' },
  { section: 'serviceOrder', key: 'requireClient', value: true },
  { section: 'serviceOrder', key: 'requireResponsibleToClose', value: true },
  { section: 'serviceOrder', key: 'requireDescriptionToClose', value: true },
  { section: 'serviceOrder', key: 'requireCancellationReason', value: true },
  { section: 'serviceOrder', key: 'allowDuplicate', value: true },
  { section: 'serviceOrder', key: 'allowAttachments', value: true },
  { section: 'serviceOrder', key: 'allowInternalComments', value: true },
  { section: 'serviceOrder', key: 'allowAssetLink', value: true },
  { section: 'serviceOrder', key: 'allowSupplierLink', value: true },
  { section: 'serviceOrder', key: 'allowInvoiceLink', value: true },
  { section: 'serviceOrder', key: 'defaultExecutionDeadlineDays', value: 3 },
  { section: 'invoice', key: 'defaultDocumentType', value: 'NFS-E' },
  { section: 'invoice', key: 'defaultSeries', value: '1' },
  { section: 'invoice', key: 'environment', value: 'HOMOLOGACAO', isCritical: true },
  { section: 'invoice', key: 'allowDraft', value: true },
  { section: 'invoice', key: 'requireServiceOrder', value: true, isCritical: true },
  { section: 'invoice', key: 'requireClient', value: true },
  { section: 'invoice', key: 'requireValidTaxId', value: true },
  { section: 'invoice', key: 'requireServiceDescription', value: true },
  { section: 'invoice', key: 'requirePositiveValue', value: true },
  { section: 'invoice', key: 'blockEditAfterIssue', value: true },
  { section: 'invoice', key: 'requireCancellationReason', value: true },
  { section: 'invoice', key: 'allowXmlUpload', value: true },
  { section: 'invoice', key: 'allowPdfGeneration', value: true },
  { section: 'invoice', key: 'allowEmailSend', value: true },
  { section: 'invoice', key: 'defaultEmail', value: 'fiscal@cisne-rondonia.com.br' },
  { section: 'invoice', key: 'defaultEmailMessage', value: 'Segue em anexo a nota fiscal emitida pela plataforma.' },
  { section: 'financial', key: 'defaultCurrency', value: 'BRL' },
  { section: 'financial', key: 'defaultPaymentMethod', value: 'PIX' },
  { section: 'financial', key: 'defaultPaymentCondition', value: 'A VISTA' },
  { section: 'financial', key: 'defaultBankAccount', value: '' },
  { section: 'financial', key: 'defaultCostCenter', value: '' },
  { section: 'financial', key: 'allowDiscount', value: true },
  { section: 'financial', key: 'allowAddition', value: true },
  { section: 'financial', key: 'allowInterest', value: true },
  { section: 'financial', key: 'allowFine', value: true },
  { section: 'financial', key: 'allowInstallments', value: true },
  { section: 'financial', key: 'maxInstallments', value: 12 },
  { section: 'financial', key: 'defaultDueDays', value: 15 },
  { section: 'financial', key: 'defaultStatus', value: 'EM_ABERTO' },
  { section: 'financial', key: 'blockSettlementWithoutPermission', value: true, isCritical: true },
  { section: 'financial', key: 'requirePaymentReceipt', value: false },
  { section: 'financial', key: 'showValuesToOperationalUsers', value: true },
  { section: 'assets', key: 'prefix', value: 'PAT' },
  { section: 'assets', key: 'autoCode', value: true },
  { section: 'assets', key: 'requireCategory', value: true },
  { section: 'assets', key: 'requireResponsible', value: true },
  { section: 'assets', key: 'requireLocation', value: true },
  { section: 'assets', key: 'requirePhoto', value: false },
  { section: 'assets', key: 'allowNoValue', value: true },
  { section: 'assets', key: 'allowWriteOff', value: true },
  { section: 'assets', key: 'requireWriteOffReason', value: true },
  { section: 'assets', key: 'allowAssetInServiceOrderWhenUnderMaintenance', value: true },
  { section: 'assets', key: 'allowWrittenOffAssetInServiceOrder', value: false },
  { section: 'assets', key: 'alertMaintenanceDue', value: true },
  { section: 'assets', key: 'maintenanceAlertDays', value: 15 },
  { section: 'assets', key: 'alertInventoryPending', value: true },
  { section: 'suppliers', key: 'requireUniqueTaxId', value: true },
  { section: 'suppliers', key: 'validateTaxId', value: true },
  { section: 'suppliers', key: 'requireAddress', value: true },
  { section: 'suppliers', key: 'requirePrimaryContact', value: true },
  { section: 'suppliers', key: 'requireBankData', value: false },
  { section: 'suppliers', key: 'requireDocumentation', value: true },
  { section: 'suppliers', key: 'allowWithoutContract', value: true },
  { section: 'suppliers', key: 'allowBlockedInNewOps', value: false },
  { section: 'suppliers', key: 'allowInactiveInNewOps', value: false },
  { section: 'suppliers', key: 'alertExpiredContract', value: true },
  { section: 'suppliers', key: 'alertPendingDocuments', value: true },
  { section: 'suppliers', key: 'requireBlockReason', value: true },
  { section: 'suppliers', key: 'requireInactivationReason', value: true },
  { section: 'notifications', key: 'enableNotifications', value: true },
  { section: 'notifications', key: 'notifyMaintenanceDue', value: true },
  { section: 'notifications', key: 'notifyContractExpired', value: true },
  { section: 'notifications', key: 'notifyDocumentsPending', value: true },
  { section: 'notifications', key: 'notifyLateServiceOrder', value: true },
  { section: 'notifications', key: 'notifyRejectedInvoice', value: true },
  { section: 'notifications', key: 'notifyLatePayment', value: true },
  { section: 'notifications', key: 'notifyAssetWithoutResponsible', value: true },
  { section: 'notifications', key: 'notifyBlockedSupplier', value: true },
  { section: 'notifications', key: 'channelEmail', value: true },
  { section: 'notifications', key: 'channelInApp', value: true },
  { section: 'notifications', key: 'notifyByRole', value: true },
  { section: 'notifications', key: 'alertAdvanceDays', value: 5 },
  { section: 'security', key: 'sessionMinutes', value: 480, isCritical: true },
  { section: 'security', key: 'idleLockMinutes', value: 30, isCritical: true },
  { section: 'security', key: 'maxLoginAttempts', value: 5, isCritical: true },
  { section: 'security', key: 'strongPassword', value: true, isCritical: true },
  { section: 'security', key: 'passwordRotationDays', value: 90 },
  { section: 'security', key: 'enableTwoFactor', value: false },
  { section: 'security', key: 'registerIp', value: true },
  { section: 'security', key: 'registerDevice', value: true },
  { section: 'security', key: 'blockAfterFailures', value: true, isCritical: true },
  { section: 'security', key: 'allowPasswordRecovery', value: true },
  { section: 'security', key: 'logLevel', value: 'info', isCritical: true }
];

export const DEFAULT_REFERENCE_DATA_SEEDS: ReferenceDataSeed[] = [
  {
    code: 'asset_category',
    name: 'Categorias de ativos',
    module: 'Ativos',
    items: [
      'Maquina',
      'Equipamento',
      'Veiculo',
      'Automovel',
      'Caminhao',
      'Ferramenta',
      'Embarcacao',
      'Item administrativo',
      'Outro'
    ]
  },
  {
    code: 'asset_status',
    name: 'Status de ativos',
    module: 'Ativos',
    items: ['Disponivel', 'Em uso', 'Locado', 'Em manutencao', 'Aguardando manutencao', 'Inativo', 'Baixado', 'Reservado']
  },
  {
    code: 'supplier_category',
    name: 'Categorias de fornecedores',
    module: 'Fornecedores',
    items: [
      'Pecas e equipamentos',
      'Manutencao',
      'Transporte',
      'Combustivel',
      'Locacao',
      'Servicos terceirizados',
      'Tecnologia',
      'Administrativo',
      'Contabilidade',
      'Juridico',
      'Seguranca',
      'Limpeza',
      'Alimentacao',
      'Outro'
    ]
  },
  {
    code: 'supplier_status',
    name: 'Status de fornecedores',
    module: 'Fornecedores',
    items: ['Ativo', 'Inativo', 'Bloqueado', 'Em analise', 'Pendente de documentos', 'Contrato vencido', 'Homologado', 'Nao homologado']
  },
  {
    code: 'service_type',
    name: 'Tipos de servico',
    module: 'Ordem de Servico',
    items: ['Locacao e Aluguel', 'Transportes e Logistica', 'Navegacao de Apoio Maritimo']
  },
  {
    code: 'service_order_status',
    name: 'Status de Ordem de Servico',
    module: 'Ordem de Servico',
    items: ['Rascunho', 'Aberta', 'Aguardando aprovacao', 'Em execucao', 'Pausada', 'Concluida', 'Cancelada']
  },
  {
    code: 'document_type',
    name: 'Tipos de documento fiscal',
    module: 'Nota Fiscal',
    items: ['NFS-e', 'NF-e', 'CT-e', 'MDF-e', 'Recibo/Fatura']
  },
  {
    code: 'financial_status',
    name: 'Status financeiros',
    module: 'Financeiro',
    items: ['Em aberto', 'Pago', 'Parcialmente pago', 'Vencido', 'Cancelado']
  },
  {
    code: 'payment_method',
    name: 'Formas de pagamento',
    module: 'Financeiro',
    items: ['Pix', 'Boleto', 'Transferencia', 'Cartao de credito', 'Cartao de debito', 'Dinheiro']
  },
  {
    code: 'payment_condition',
    name: 'Condicoes de pagamento',
    module: 'Financeiro',
    items: ['A vista', '7 dias', '15 dias', '30 dias', '45 dias', '60 dias']
  },
  {
    code: 'priority',
    name: 'Prioridades',
    module: 'Operacional',
    items: ['Baixa', 'Media', 'Alta', 'Critica']
  }
];

export const DEFAULT_INTEGRATION_SEEDS: IntegrationSeed[] = [
  {
    code: 'fiscal_api',
    name: 'API fiscal',
    provider: 'Fiscal',
    environment: 'HOMOLOGACAO',
    status: 'INATIVA'
  },
  {
    code: 'cep_api',
    name: 'API de CEP',
    provider: 'CEP',
    environment: 'HOMOLOGACAO',
    status: 'INATIVA'
  },
  {
    code: 'email_api',
    name: 'API de e-mail',
    provider: 'Email',
    environment: 'HOMOLOGACAO',
    status: 'INATIVA'
  },
  {
    code: 'storage_api',
    name: 'API de armazenamento',
    provider: 'Storage',
    environment: 'HOMOLOGACAO',
    status: 'INATIVA'
  }
];
