import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Download,
  History,
  Layers3,
  Plus,
  RefreshCcw,
  Save,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  SquarePen,
  TestTube2,
  ToggleLeft,
  ToggleRight,
  Trash2
} from 'lucide-react';

import { useAuditLogs } from '@/features/audit/api/audit.api';
import {
  type ReferenceDataItem,
  exportSettings,
  useCreateReferenceData,
  useCreateReferenceDataType,
  useRestoreSettings,
  useSettingsOverview,
  useTestIntegration,
  useUpdateIntegration,
  useUpdateReferenceData,
  useUpdateReferenceDataType,
  useUpdateRolePermissions,
  useUpdateSettings
} from '@/features/settings/api/settings.api';
import { useAuthStore } from '@/features/auth/model';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import { isValidCpfCnpj } from '@/shared/lib/validators/cpf-cnpj';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  DataTable,
  FilterBar,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import './settings.page.css';
import '../pages.css';

type SettingFieldType = 'text' | 'number' | 'select' | 'toggle' | 'textarea';

interface SettingFieldDescriptor {
  key: string;
  label: string;
  type: SettingFieldType;
  help?: string;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
}

interface IntegrationDraft {
  id: string;
  name: string;
  provider?: string;
  environment: string;
  status: string;
  endpointUrl?: string;
  credentialsText: string;
  metadataText: string;
  isActive: boolean;
}

interface ReferenceEditorState {
  mode: 'type' | 'item';
  id?: string;
  typeCode?: string;
  name: string;
  code: string;
  description: string;
  module: string;
  displayOrder: string;
  isActive: boolean;
  isSystem: boolean;
}

interface FieldRenderProps {
  section: string;
  field: SettingFieldDescriptor;
  value: unknown;
  onChange: (section: string, key: string, nextValue: unknown) => void;
  disabled?: boolean;
}

const sectionTabs = [
  { id: 'general', label: 'Geral', icon: SlidersHorizontal },
  { id: 'company', label: 'Empresa', icon: Building2 },
  { id: 'operational', label: 'Operacional', icon: SlidersHorizontal },
  { id: 'serviceOrder', label: 'Ordem de Servico', icon: Layers3 },
  { id: 'invoice', label: 'Nota Fiscal', icon: Layers3 },
  { id: 'financial', label: 'Financeiro', icon: Layers3 },
  { id: 'assets', label: 'Ativos', icon: Layers3 },
  { id: 'suppliers', label: 'Fornecedores', icon: Layers3 },
  { id: 'reference', label: 'Dados de Referencia', icon: Search },
  { id: 'access', label: 'Usuarios e Permissoes', icon: ShieldCheck },
  { id: 'notifications', label: 'Notificacoes', icon: ToggleRight },
  { id: 'security', label: 'Seguranca', icon: ShieldCheck },
  { id: 'integrations', label: 'Integracoes', icon: Layers3 },
  { id: 'audit', label: 'Auditoria', icon: History }
] as const;

const generalFields: SettingFieldDescriptor[] = [
  { key: 'platformName', label: 'Nome da plataforma', type: 'text' },
  { key: 'systemShortName', label: 'Nome curto do sistema', type: 'text' },
  {
    key: 'defaultLanguage',
    label: 'Idioma padrao',
    type: 'select',
    options: [
      { value: 'pt-BR', label: 'Portugues (Brasil)' },
      { value: 'en-US', label: 'Ingles (EUA)' }
    ]
  },
  { key: 'timezone', label: 'Fuso horario', type: 'text', placeholder: 'America/Cuiaba' },
  {
    key: 'dateFormat',
    label: 'Formato de data',
    type: 'select',
    options: [
      { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
      { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' }
    ]
  },
  {
    key: 'currencyFormat',
    label: 'Formato de moeda',
    type: 'select',
    options: [
      { value: 'BRL', label: 'BRL' },
      { value: 'USD', label: 'USD' }
    ]
  },
  { key: 'defaultCountry', label: 'Pais padrao', type: 'text' },
  { key: 'defaultState', label: 'Estado padrao', type: 'text' },
  { key: 'defaultCity', label: 'Cidade padrao', type: 'text' },
  {
    key: 'visualTheme',
    label: 'Tema visual',
    type: 'select',
    options: [
      { value: 'system', label: 'Sistema' },
      { value: 'light', label: 'Claro' },
      { value: 'dark', label: 'Escuro' }
    ]
  },
  { key: 'systemLogoUrl', label: 'Logo do sistema', type: 'text', placeholder: 'https://...' },
  { key: 'companyLogoUrl', label: 'Logo da empresa', type: 'text', placeholder: 'https://...' },
  { key: 'defaultSenderEmail', label: 'E-mail padrao de envio', type: 'text' },
  { key: 'supportPhone', label: 'Telefone de suporte', type: 'text' },
  { key: 'defaultSystemMessage', label: 'Mensagem padrao do sistema', type: 'textarea' },
  {
    key: 'platformStatus',
    label: 'Status geral da plataforma',
    type: 'select',
    options: [
      { value: 'ATIVA', label: 'Ativa' },
      { value: 'MANUTENCAO', label: 'Em manutencao' },
      { value: 'RESTRITA', label: 'Restrita' }
    ]
  }
];

const companyFields: SettingFieldDescriptor[] = [
  { key: 'legalName', label: 'Razao social', type: 'text' },
  { key: 'tradeName', label: 'Nome fantasia', type: 'text' },
  { key: 'taxId', label: 'CNPJ', type: 'text' },
  { key: 'stateRegistration', label: 'Inscricao estadual', type: 'text' },
  { key: 'municipalRegistration', label: 'Inscricao municipal', type: 'text' },
  { key: 'street', label: 'Endereco', type: 'text' },
  { key: 'number', label: 'Numero', type: 'text' },
  { key: 'district', label: 'Bairro', type: 'text' },
  { key: 'city', label: 'Cidade', type: 'text' },
  { key: 'state', label: 'Estado', type: 'text' },
  { key: 'zipCode', label: 'CEP', type: 'text' },
  { key: 'phone', label: 'Telefone', type: 'text' },
  { key: 'email', label: 'E-mail', type: 'text' },
  { key: 'website', label: 'Site', type: 'text' },
  { key: 'legalResponsible', label: 'Responsavel legal', type: 'text' },
  { key: 'logoUrl', label: 'Logo da empresa', type: 'text' },
  { key: 'notes', label: 'Observacoes', type: 'textarea' }
];

const operationalFields: SettingFieldDescriptor[] = [
  { key: 'allowManualCodeCreation', label: 'Permitir criacao manual de codigos', type: 'toggle' },
  { key: 'autoGenerateCodes', label: 'Gerar codigos automaticamente', type: 'toggle' },
  { key: 'defaultServiceOrderPrefix', label: 'Prefixo padrao para OS', type: 'text' },
  { key: 'defaultAssetPrefix', label: 'Prefixo padrao para ativos', type: 'text' },
  { key: 'defaultSupplierPrefix', label: 'Prefixo padrao para fornecedores', type: 'text' },
  { key: 'defaultContractPrefix', label: 'Prefixo padrao para contratos', type: 'text' },
  { key: 'allowDeleteWithHistory', label: 'Permitir exclusao com historico', type: 'toggle' },
  { key: 'requireCancellationReason', label: 'Exigir motivo para cancelamento', type: 'toggle' },
  { key: 'requireResponsibleInCriticalOps', label: 'Exigir responsavel em operacoes criticas', type: 'toggle' },
  { key: 'requireIrreversibleActionConfirmation', label: 'Exigir confirmacao para acoes irreversiveis', type: 'toggle' },
  { key: 'allowDuplicateRecords', label: 'Permitir duplicacao de registros', type: 'toggle' },
  { key: 'allowAttachments', label: 'Permitir anexos', type: 'toggle' },
  { key: 'allowInternalComments', label: 'Permitir comentarios internos', type: 'toggle' },
  { key: 'allowManualStatusChanges', label: 'Permitir alteracao manual de status', type: 'toggle' },
  { key: 'blockEditingAfterCompletion', label: 'Bloquear edicao apos finalizacao', type: 'toggle' },
  { key: 'defaultItemsPerPage', label: 'Itens padrao por pagina', type: 'number' },
  { key: 'defaultAfterLoginPage', label: 'Pagina inicial apos login', type: 'text' }
];

const serviceOrderFields: SettingFieldDescriptor[] = [
  { key: 'prefix', label: 'Prefixo da OS', type: 'text' },
  { key: 'autoNumbering', label: 'Numeracao automatica', type: 'toggle' },
  {
    key: 'defaultStatus',
    label: 'Status padrao',
    type: 'select',
    options: [
      { value: 'RASCUNHO', label: 'Rascunho' },
      { value: 'ABERTA', label: 'Aberta' },
      { value: 'AGUARDANDO_APROVACAO', label: 'Aguardando aprovacao' },
      { value: 'EM_EXECUCAO', label: 'Em execucao' },
      { value: 'PAUSADA', label: 'Pausada' },
      { value: 'CONCLUIDA', label: 'Concluida' },
      { value: 'CANCELADA', label: 'Cancelada' }
    ]
  },
  { key: 'requireClient', label: 'Exigir cliente', type: 'toggle' },
  { key: 'requireResponsibleToClose', label: 'Exigir responsavel para concluir', type: 'toggle' },
  { key: 'requireDescriptionToClose', label: 'Exigir descricao para concluir', type: 'toggle' },
  { key: 'requireCancellationReason', label: 'Exigir motivo para cancelamento', type: 'toggle' },
  { key: 'allowDuplicate', label: 'Permitir duplicar OS', type: 'toggle' },
  { key: 'allowAttachments', label: 'Permitir anexos', type: 'toggle' },
  { key: 'allowInternalComments', label: 'Permitir comentarios internos', type: 'toggle' },
  { key: 'allowAssetLink', label: 'Permitir vinculo com ativos', type: 'toggle' },
  { key: 'allowSupplierLink', label: 'Permitir vinculo com fornecedores', type: 'toggle' },
  { key: 'allowInvoiceLink', label: 'Permitir vinculo com nota fiscal', type: 'toggle' },
  { key: 'defaultExecutionDeadlineDays', label: 'Prazo padrao de execucao (dias)', type: 'number' }
];

const invoiceFields: SettingFieldDescriptor[] = [
  {
    key: 'defaultDocumentType',
    label: 'Tipo de documento padrao',
    type: 'select',
    options: [
      { value: 'NFS-E', label: 'NFS-e' },
      { value: 'NF-E', label: 'NF-e' },
      { value: 'CT-E', label: 'CT-e' },
      { value: 'MDF-E', label: 'MDF-e' },
      { value: 'RECIBO_FATURA', label: 'Recibo/Fatura' }
    ]
  },
  { key: 'defaultSeries', label: 'Serie padrao', type: 'text' },
  {
    key: 'environment',
    label: 'Ambiente fiscal',
    type: 'select',
    options: [
      { value: 'HOMOLOGACAO', label: 'Homologacao' },
      { value: 'PRODUCAO', label: 'Producao' }
    ]
  },
  { key: 'allowDraft', label: 'Permitir nota em edicao', type: 'toggle' },
  { key: 'requireServiceOrder', label: 'Exigir OS vinculada', type: 'toggle' },
  { key: 'requireClient', label: 'Exigir cliente', type: 'toggle' },
  { key: 'requireValidTaxId', label: 'Exigir CPF/CNPJ valido', type: 'toggle' },
  { key: 'requireServiceDescription', label: 'Exigir descricao do servico', type: 'toggle' },
  { key: 'requirePositiveValue', label: 'Exigir valor maior que zero', type: 'toggle' },
  { key: 'blockEditAfterIssue', label: 'Bloquear edicao apos emissao', type: 'toggle' },
  { key: 'requireCancellationReason', label: 'Exigir motivo para cancelamento', type: 'toggle' },
  { key: 'allowXmlUpload', label: 'Permitir upload de XML', type: 'toggle' },
  { key: 'allowPdfGeneration', label: 'Permitir geracao de PDF', type: 'toggle' },
  { key: 'allowEmailSend', label: 'Permitir envio por e-mail', type: 'toggle' },
  { key: 'defaultEmail', label: 'E-mail padrao para envio', type: 'text' },
  { key: 'defaultEmailMessage', label: 'Mensagem padrao do e-mail', type: 'textarea' }
];

const financialFields: SettingFieldDescriptor[] = [
  { key: 'defaultCurrency', label: 'Moeda padrao', type: 'text' },
  { key: 'defaultPaymentMethod', label: 'Forma de pagamento padrao', type: 'text' },
  { key: 'defaultPaymentCondition', label: 'Condicao de pagamento padrao', type: 'text' },
  { key: 'defaultBankAccount', label: 'Conta bancaria padrao', type: 'text' },
  { key: 'defaultCostCenter', label: 'Centro de custo padrao', type: 'text' },
  { key: 'allowDiscount', label: 'Permitir desconto', type: 'toggle' },
  { key: 'allowAddition', label: 'Permitir acrescimo', type: 'toggle' },
  { key: 'allowInterest', label: 'Permitir juros', type: 'toggle' },
  { key: 'allowFine', label: 'Permitir multa', type: 'toggle' },
  { key: 'allowInstallments', label: 'Permitir parcelamento', type: 'toggle' },
  { key: 'maxInstallments', label: 'Numero maximo de parcelas', type: 'number' },
  { key: 'defaultDueDays', label: 'Dias padrao para vencimento', type: 'number' },
  { key: 'defaultStatus', label: 'Status financeiro padrao', type: 'text' },
  { key: 'blockSettlementWithoutPermission', label: 'Bloquear baixa sem permissao', type: 'toggle' },
  { key: 'requirePaymentReceipt', label: 'Exigir comprovante de pagamento', type: 'toggle' },
  { key: 'showValuesToOperationalUsers', label: 'Exibir valores para usuarios operacionais', type: 'toggle' }
];

const assetFields: SettingFieldDescriptor[] = [
  { key: 'prefix', label: 'Prefixo do codigo patrimonial', type: 'text' },
  { key: 'autoCode', label: 'Geracao automatica de codigo patrimonial', type: 'toggle' },
  { key: 'requireCategory', label: 'Exigir categoria do ativo', type: 'toggle' },
  { key: 'requireResponsible', label: 'Exigir responsavel', type: 'toggle' },
  { key: 'requireLocation', label: 'Exigir localizacao', type: 'toggle' },
  { key: 'requirePhoto', label: 'Exigir foto', type: 'toggle' },
  { key: 'allowNoValue', label: 'Permitir ativo sem valor patrimonial', type: 'toggle' },
  { key: 'allowWriteOff', label: 'Permitir baixa de ativo', type: 'toggle' },
  { key: 'requireWriteOffReason', label: 'Exigir motivo para baixa', type: 'toggle' },
  { key: 'allowAssetInServiceOrderWhenUnderMaintenance', label: 'Permitir ativo em manutencao em OS', type: 'toggle' },
  { key: 'allowWrittenOffAssetInServiceOrder', label: 'Permitir ativo baixado em OS', type: 'toggle' },
  { key: 'alertMaintenanceDue', label: 'Gerar alerta de manutencao vencida', type: 'toggle' },
  { key: 'maintenanceAlertDays', label: 'Dias antes do alerta de manutencao', type: 'number' },
  { key: 'alertInventoryPending', label: 'Gerar alerta de inventario pendente', type: 'toggle' }
];

const supplierFields: SettingFieldDescriptor[] = [
  { key: 'requireUniqueTaxId', label: 'Exigir CNPJ/CPF unico', type: 'toggle' },
  { key: 'validateTaxId', label: 'Validar CNPJ/CPF', type: 'toggle' },
  { key: 'requireAddress', label: 'Exigir endereco', type: 'toggle' },
  { key: 'requirePrimaryContact', label: 'Exigir contato principal', type: 'toggle' },
  { key: 'requireBankData', label: 'Exigir dados bancarios', type: 'toggle' },
  { key: 'requireDocumentation', label: 'Exigir documentacao', type: 'toggle' },
  { key: 'allowWithoutContract', label: 'Permitir fornecedor sem contrato', type: 'toggle' },
  { key: 'allowBlockedInNewOps', label: 'Permitir fornecedor bloqueado em novas operacoes', type: 'toggle' },
  { key: 'allowInactiveInNewOps', label: 'Permitir fornecedor inativo em novas operacoes', type: 'toggle' },
  { key: 'alertExpiredContract', label: 'Gerar alerta de contrato vencido', type: 'toggle' },
  { key: 'alertPendingDocuments', label: 'Gerar alerta de documentacao pendente', type: 'toggle' },
  { key: 'requireBlockReason', label: 'Exigir motivo para bloqueio', type: 'toggle' },
  { key: 'requireInactivationReason', label: 'Exigir motivo para inativacao', type: 'toggle' }
];

const notificationFields: SettingFieldDescriptor[] = [
  { key: 'enableNotifications', label: 'Ativar notificacoes do sistema', type: 'toggle' },
  { key: 'notifyMaintenanceDue', label: 'Notificar manutencao vencida', type: 'toggle' },
  { key: 'notifyContractExpired', label: 'Notificar contrato vencido', type: 'toggle' },
  { key: 'notifyDocumentsPending', label: 'Notificar documentacao pendente', type: 'toggle' },
  { key: 'notifyLateServiceOrder', label: 'Notificar OS atrasada', type: 'toggle' },
  { key: 'notifyRejectedInvoice', label: 'Notificar nota rejeitada', type: 'toggle' },
  { key: 'notifyLatePayment', label: 'Notificar pagamento vencido', type: 'toggle' },
  { key: 'notifyAssetWithoutResponsible', label: 'Notificar ativo sem responsavel', type: 'toggle' },
  { key: 'notifyBlockedSupplier', label: 'Notificar fornecedor bloqueado', type: 'toggle' },
  { key: 'channelEmail', label: 'Notificar por e-mail', type: 'toggle' },
  { key: 'channelInApp', label: 'Notificar dentro do sistema', type: 'toggle' },
  { key: 'notifyByRole', label: 'Notificar usuarios por perfil', type: 'toggle' },
  { key: 'alertAdvanceDays', label: 'Dias de antecedencia para alertas', type: 'number' }
];

const securityFields: SettingFieldDescriptor[] = [
  { key: 'sessionMinutes', label: 'Tempo de sessao (minutos)', type: 'number' },
  { key: 'idleLockMinutes', label: 'Bloqueio por inatividade (minutos)', type: 'number' },
  { key: 'maxLoginAttempts', label: 'Tentativas maximas de login', type: 'number' },
  { key: 'strongPassword', label: 'Exigir senha forte', type: 'toggle' },
  { key: 'passwordRotationDays', label: 'Troca periodica de senha (dias)', type: 'number' },
  { key: 'enableTwoFactor', label: 'Permitir autenticao em dois fatores', type: 'toggle' },
  { key: 'registerIp', label: 'Registrar IP de acesso', type: 'toggle' },
  { key: 'registerDevice', label: 'Registrar dispositivo', type: 'toggle' },
  { key: 'blockAfterFailures', label: 'Bloquear usuario apos tentativas invalidas', type: 'toggle' },
  { key: 'allowPasswordRecovery', label: 'Permitir recuperacao de senha', type: 'toggle' },
  {
    key: 'logLevel',
    label: 'Nivel de log do sistema',
    type: 'select',
    options: [
      { value: 'error', label: 'Error' },
      { value: 'warn', label: 'Warn' },
      { value: 'info', label: 'Info' },
      { value: 'debug', label: 'Debug' }
    ]
  }
];

const integrationOptions = {
  environment: [
    { value: 'HOMOLOGACAO', label: 'Homologacao' },
    { value: 'PRODUCAO', label: 'Producao' }
  ],
  status: [
    { value: 'ATIVA', label: 'Ativa' },
    { value: 'INATIVA', label: 'Inativa' },
    { value: 'ERRO', label: 'Erro' },
    { value: 'EM_TESTE', label: 'Em teste' }
  ]
};

function getSectionValue(
  overview: ReturnType<typeof useSettingsOverview>['data'] | undefined,
  draft: Record<string, Record<string, unknown>>,
  section: string,
  key: string
): unknown {
  const override = draft[section]?.[key];
  if (override !== undefined) {
    return override;
  }

  const current = overview?.platformSettings.find((item) => item.section === section && item.key === key);
  return current?.value ?? '';
}

function buildSettingsPayload(
  overview: ReturnType<typeof useSettingsOverview>['data'] | undefined,
  draft: Record<string, Record<string, unknown>>,
  companyDraft: Record<string, unknown>,
  reason?: string
) {
  const company = overview?.company ?? null;
  const platformSettings = overview?.platformSettings ?? [];
  const allowedCompanyKeys = new Set(companyFields.map((field) => field.key));
  const companyPayload = Object.fromEntries(
    Object.entries(companyDraft).filter(([key]) => allowedCompanyKeys.has(key))
  );
  const companyBase: Record<string, unknown> = {};
  if (company) {
    const companyRecord = company as unknown as Record<string, unknown>;
    for (const field of companyFields) {
      companyBase[field.key] = companyRecord[field.key] ?? '';
    }
  }
  const platformDraft = draft;

  const payload = {
    company: { ...companyBase, ...companyPayload },
    platformSettings: platformSettings.map((setting) => ({
      section: setting.section,
      key: setting.key,
      value: (() => {
        const sectionDraft = platformDraft[setting.section] ?? {};
        return sectionDraft[setting.key] !== undefined ? sectionDraft[setting.key] : setting.value;
      })(),
      isSensitive: setting.isSensitive,
      isCritical: setting.isCritical
    }))
  };

  return {
    ...payload,
    reason
  };
}

function normalizeText(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return `${value}`;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  try {
    return JSON.stringify(value);
  } catch {
    return '';
  }
}

function FieldRenderer({ section, field, value, onChange, disabled }: FieldRenderProps): React.JSX.Element {
  const inputId = `${section}-${field.key}`;

  if (field.type === 'toggle') {
    return (
      <label
        htmlFor={inputId}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '12px 14px',
          border: '1px solid var(--border-subtle)',
          borderRadius: 12,
          background: 'var(--surface)'
        }}
      >
        <input
          id={inputId}
          type="checkbox"
          checked={Boolean(value)}
          disabled={disabled}
          onChange={(event) => onChange(section, field.key, event.target.checked)}
          style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
        />
        <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>{field.label}</span>
          {field.help ? <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{field.help}</span> : null}
        </span>
      </label>
    );
  }

  if (field.type === 'select') {
    return (
      <Select
        id={inputId}
        label={field.label}
        value={normalizeText(value)}
        onChange={(event) => onChange(section, field.key, event.target.value)}
        options={field.options}
        placeholder={field.placeholder}
      />
    );
  }

  if (field.type === 'textarea') {
    return (
      <div className="field">
        <label htmlFor={inputId}>{field.label}</label>
        <textarea
          id={inputId}
          value={normalizeText(value)}
          disabled={disabled}
          placeholder={field.placeholder}
          onChange={(event) => onChange(section, field.key, event.target.value)}
          rows={4}
        />
        {field.help ? <p className="field-error" style={{ color: 'var(--text-muted)' }}>{field.help}</p> : null}
      </div>
    );
  }

  return (
    <Input
      id={inputId}
      label={field.label}
      type={field.type === 'number' ? 'number' : 'text'}
      value={normalizeText(value)}
      disabled={disabled}
      placeholder={field.placeholder}
      onChange={(event) => {
        if (field.type === 'number') {
          onChange(section, field.key, event.target.value === '' ? '' : Number(event.target.value));
          return;
        }
        onChange(section, field.key, event.target.value);
      }}
    />
  );
}

function SectionCard({
  title,
  subtitle,
  icon,
  children,
  actions
}: {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  actions?: React.ReactNode;
}): React.JSX.Element {
  return (
    <Card className="settings-card" style={{ marginBottom: 16 }}>
      {(icon || actions) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 16
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {icon ? (
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 12,
                  background: 'var(--primary-subtle)',
                  color: 'var(--primary)',
                  display: 'grid',
                  placeItems: 'center'
                }}
              >
                {icon}
              </div>
            ) : null}
            <div>
              <h3 style={{ margin: 0, fontSize: '1rem' }}>{title}</h3>
              {subtitle ? <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>{subtitle}</p> : null}
            </div>
          </div>
          {actions}
        </div>
      )}
      {children}
    </Card>
  );
}

export function SettingsPage(): React.JSX.Element {
  const user = useAuthStore((state) => state.user);
  const toast = useToastStore((state) => state.push);
  const [activeTab, setActiveTab] = useState<(typeof sectionTabs)[number]['id']>('general');
  const [draftSettings, setDraftSettings] = useState<Record<string, Record<string, unknown>>>({});
  const [companyDraft, setCompanyDraft] = useState<Record<string, unknown>>({});
  const [referenceSearch, setReferenceSearch] = useState('');
  const [referenceTypeFilter, setReferenceTypeFilter] = useState('');
  const [referenceActiveFilter, setReferenceActiveFilter] = useState('');
  const [referenceEditor, setReferenceEditor] = useState<ReferenceEditorState | null>(null);
  const [selectedRoleId, setSelectedRoleId] = useState('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [integrationDrafts, setIntegrationDrafts] = useState<Record<string, IntegrationDraft>>({});
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [restoreReason, setRestoreReason] = useState('');
  const [auditAction, setAuditAction] = useState('');
  const [page, setPage] = useState(1);

  const overviewQuery = useSettingsOverview();
  const updateSettingsMutation = useUpdateSettings();
  const restoreSettingsMutation = useRestoreSettings();
  const createTypeMutation = useCreateReferenceDataType();
  const updateTypeMutation = useUpdateReferenceDataType();
  const createReferenceMutation = useCreateReferenceData();
  const updateReferenceMutation = useUpdateReferenceData();
  const updateRoleMutation = useUpdateRolePermissions();
  const updateIntegrationMutation = useUpdateIntegration();
  const testIntegrationMutation = useTestIntegration();
  const auditQuery = useAuditLogs({
    page,
    limit: 10,
    resource: 'settings',
    action: auditAction || undefined
  });

  const overview = overviewQuery.data;

  useEffect(() => {
    if (!overview) {
      return;
    }

    setDraftSettings({});
    setCompanyDraft(overview.company ? { ...overview.company } : {});
    setIntegrationDrafts(
      Object.fromEntries(
        overview.integrations.map((integration) => [
          integration.id,
          {
            id: integration.id,
            name: integration.name,
            provider: integration.provider ?? '',
            environment: integration.environment,
            status: integration.status,
            endpointUrl: integration.endpointUrl ?? '',
            credentialsText: '',
            metadataText: integration.metadata ? JSON.stringify(integration.metadata, null, 2) : '',
            isActive: integration.isActive
          }
        ])
      )
    );

    const firstRole = overview.accessControl.roles[0];
    setSelectedRoleId((current) =>
      current && overview.accessControl.roles.some((role) => role.id === current) ? current : firstRole?.id ?? ''
    );
  }, [overview]);

  useEffect(() => {
    if (!overview) {
      return;
    }

    const currentRole = overview.accessControl.roles.find((role) => role.id === selectedRoleId);
    if (currentRole) {
      setSelectedPermissions(currentRole.permissions);
    }
  }, [overview, selectedRoleId]);

  const referenceData = useMemo(() => {
    const search = referenceSearch.trim().toLowerCase();

    return (overview?.referenceData ?? [])
      .filter((item) => {
        const matchesType = referenceTypeFilter ? item.typeCode === referenceTypeFilter : true;
      const matchesActive = referenceActiveFilter ? normalizeText(item.isActive) === referenceActiveFilter : true;
        const matchesSearch = search
          ? [item.name, item.code, item.description ?? '', item.typeName, item.module ?? '']
              .join(' ')
              .toLowerCase()
              .includes(search)
          : true;
        return matchesType && matchesActive && matchesSearch;
      })
      .sort((a, b) => a.displayOrder - b.displayOrder || a.name.localeCompare(b.name));
  }, [overview?.referenceData, referenceActiveFilter, referenceSearch, referenceTypeFilter]);

  const currentRole = overview?.accessControl.roles.find((role) => role.id === selectedRoleId) ?? null;
  const isSuperAdmin = Boolean(user?.roles.includes('SUPER_ADMIN'));

  const saveChanges = async (): Promise<void> => {
    try {
      if (!overview) {
        return;
      }

      if (companyDraft.taxId && !isValidCpfCnpj(normalizeText(companyDraft.taxId))) {
        toast({ type: 'error', message: 'CPF/CNPJ da empresa invalido.' });
        return;
      }

      const hasCriticalChanges = overview.platformSettings.some((setting) => {
        const next = draftSettings[setting.section]?.[setting.key];
        return setting.isCritical && next !== undefined && next !== setting.value;
      });

      let reason: string | undefined;
      if (hasCriticalChanges) {
        const confirmed = window.confirm('Voce esta alterando configuracoes criticas. Deseja continuar?');
        if (!confirmed) {
          return;
        }
        reason = window.prompt('Informe o motivo da alteracao critica:') ?? undefined;
        if (!reason) {
          toast({ type: 'error', message: 'O motivo e obrigatorio para alteracoes criticas.' });
          return;
        }
      }

      const payload = buildSettingsPayload(overview, draftSettings, companyDraft, reason);
      await updateSettingsMutation.mutateAsync(payload);
      toast({ type: 'success', message: 'Configuracoes salvas com sucesso.' });
      setDraftSettings({});
      setCompanyDraft(overview.company ? { ...overview.company } : {});
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleExport = async (): Promise<void> => {
    try {
      const data = await exportSettings();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `settings-export-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast({ type: 'success', message: 'Exportacao gerada.' });
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleRestore = async (): Promise<void> => {
    try {
      if (!restoreReason.trim()) {
        toast({ type: 'error', message: 'Informe o motivo da restauracao.' });
        return;
      }

      await restoreSettingsMutation.mutateAsync(restoreReason.trim());
      toast({ type: 'success', message: 'Padroes restaurados com sucesso.' });
      setRestoreReason('');
      setRestoreModalOpen(false);
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleSaveReference = async (): Promise<void> => {
    try {
      if (!referenceEditor) {
        return;
      }

      if (referenceEditor.mode === 'type') {
        const payload = {
          name: referenceEditor.name,
          code: referenceEditor.code || undefined,
          description: referenceEditor.description || undefined,
          module: referenceEditor.module || undefined,
          isSystem: referenceEditor.isSystem
        };

        if (referenceEditor.id) {
          await updateTypeMutation.mutateAsync({ id: referenceEditor.id, ...payload });
        } else {
          await createTypeMutation.mutateAsync(payload);
        }
      } else {
        const payload = {
          typeCode: referenceEditor.typeCode ?? '',
          name: referenceEditor.name,
          code: referenceEditor.code || undefined,
          description: referenceEditor.description || undefined,
          module: referenceEditor.module || undefined,
          displayOrder: referenceEditor.displayOrder ? Number(referenceEditor.displayOrder) : 0,
          isActive: referenceEditor.isActive
        };

        if (referenceEditor.id) {
          await updateReferenceMutation.mutateAsync({ id: referenceEditor.id, ...payload });
        } else {
          await createReferenceMutation.mutateAsync(payload);
        }
      }

      toast({ type: 'success', message: 'Registro salvo com sucesso.' });
      setReferenceEditor(null);
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleSaveRolePermissions = async (): Promise<void> => {
    try {
      if (!selectedRoleId) {
        return;
      }

      await updateRoleMutation.mutateAsync({
        roleId: selectedRoleId,
        permissionCodes: selectedPermissions,
        reason: 'Atualizacao manual de permissoes'
      });
      toast({ type: 'success', message: 'Permissoes atualizadas.' });
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleSaveIntegration = async (id: string): Promise<void> => {
    try {
      const draft = integrationDrafts[id];
      if (!draft) {
        return;
      }

      let credentials: Record<string, unknown> | undefined;
      let metadata: Record<string, unknown> | undefined;

      try {
        credentials = draft.credentialsText.trim() ? JSON.parse(draft.credentialsText) : undefined;
      } catch {
        toast({ type: 'error', message: 'Credenciais invalidas. Use JSON valido.' });
        return;
      }

      try {
        metadata = draft.metadataText.trim() ? JSON.parse(draft.metadataText) : undefined;
      } catch {
        toast({ type: 'error', message: 'Metadados invalidos. Use JSON valido.' });
        return;
      }

      await updateIntegrationMutation.mutateAsync({
        id,
        name: draft.name,
        provider: draft.provider,
        environment: draft.environment,
        status: draft.status,
        endpointUrl: draft.endpointUrl,
        credentials,
        metadata,
        isActive: draft.isActive
      });

      toast({ type: 'success', message: 'Integracao salva.' });
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleTestIntegration = async (id: string): Promise<void> => {
    try {
      const result = await testIntegrationMutation.mutateAsync(id);
      toast({
        type: result.status === 'ATIVA' ? 'success' : 'error',
        message: `${result.message}`
      });
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  const handleToggleReferenceStatus = async (row: ReferenceDataItem): Promise<void> => {
    try {
      await updateReferenceMutation.mutateAsync({
        id: row.id,
        isActive: !row.isActive
      });
      toast({ type: 'success', message: row.isActive ? 'Registro inativado.' : 'Registro ativado.' });
    } catch (error) {
      toast({ type: 'error', message: getApiErrorMessage(error) });
    }
  };

  if (overviewQuery.isLoading && !overview) {
    return <div className="app-loading">Carregando configuracoes...</div>;
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Governanca"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Configuracoes' }
            ]}
          />
        }
        title="Configuracoes"
        subtitle="Regras de governanca, preferencias operacionais e dados de referencia configuraveis."
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <Button onClick={() => void saveChanges()} disabled={updateSettingsMutation.isPending}>
            <Save size={16} />
            Salvar alteracoes
          </Button>
          <Button variant="secondary" onClick={() => setRestoreModalOpen(true)} disabled={restoreSettingsMutation.isPending}>
            <RefreshCcw size={16} />
            Restaurar padrao
          </Button>
          <Button variant="secondary" onClick={() => void handleExport()}>
            <Download size={16} />
            Exportar configuracoes
          </Button>
          <Button variant="secondary" onClick={() => void overviewQuery.refetch()}>
            <RefreshCcw size={16} />
            Atualizar
          </Button>
          <Button variant="secondary" onClick={() => setActiveTab('audit')}>
            <History size={16} />
            Historico de alteracoes
          </Button>
        </div>
        <StatusBadge label={overview?.company?.legalName ?? 'Empresa nao configurada'} tone="green" />
      </div>

      {overviewQuery.isError ? (
        <Alert
          variant="danger"
          message={getApiErrorMessage(overviewQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void overviewQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : null}

      <Card>
        <div
          style={{
            display: 'flex',
            gap: 8,
            overflowX: 'auto',
            paddingBottom: 4
          }}
        >
          {sectionTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                style={{
                  border: '1px solid var(--border-subtle)',
                  background: active ? 'var(--primary)' : 'var(--surface)',
                  color: active ? 'white' : 'var(--text)',
                  borderRadius: 999,
                  padding: '9px 14px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </Card>

      {activeTab === 'general' ? (
        <SectionCard title="Configuracoes gerais" subtitle="Parametros basicos da plataforma." icon={<SlidersHorizontal size={18} />}>
          <div className="settings-grid">
            {generalFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="general"
                field={field}
                value={getSectionValue(overview, draftSettings, 'general', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'company' ? (
        <SectionCard title="Dados da empresa" subtitle="Cadastro institucional e fiscal da empresa." icon={<Building2 size={18} />}>
          <div className="settings-grid">
            {companyFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="company"
                field={field}
                value={companyDraft[field.key] ?? ''}
                onChange={(_, key, nextValue) => setCompanyDraft((current) => ({ ...current, [key]: nextValue }))}
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'operational' ? (
        <SectionCard title="Preferencias operacionais" subtitle="Regras de funcionamento e produtividade." icon={<SlidersHorizontal size={18} />}>
          <div className="settings-grid">
            {operationalFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="operational"
                field={field}
                value={getSectionValue(overview, draftSettings, 'operational', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'serviceOrder' ? (
        <SectionCard title="Configuracoes de Ordem de Servico" subtitle="Workflow, validacoes e anexos." icon={<Layers3 size={18} />}>
          <div className="settings-grid">
            {serviceOrderFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="serviceOrder"
                field={field}
                value={getSectionValue(overview, draftSettings, 'serviceOrder', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'invoice' ? (
        <SectionCard title="Configuracoes de Nota Fiscal" subtitle="Parametros fiscais e de emissao." icon={<Layers3 size={18} />}>
          <div className="settings-grid">
            {invoiceFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="invoice"
                field={field}
                value={getSectionValue(overview, draftSettings, 'invoice', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'financial' ? (
        <SectionCard title="Configuracoes financeiras" subtitle="Valores, parcelamento e status financeiros." icon={<Layers3 size={18} />}>
          <div className="settings-grid">
            {financialFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="financial"
                field={field}
                value={getSectionValue(overview, draftSettings, 'financial', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'assets' ? (
        <SectionCard title="Configuracoes de ativos" subtitle="Patrimonio, manutencao e inventario." icon={<Layers3 size={18} />}>
          <div className="settings-grid">
            {assetFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="assets"
                field={field}
                value={getSectionValue(overview, draftSettings, 'assets', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'suppliers' ? (
        <SectionCard title="Configuracoes de fornecedores" subtitle="Homologacao, bloqueio e documentacao." icon={<Layers3 size={18} />}>
          <div className="settings-grid">
            {supplierFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="suppliers"
                field={field}
                value={getSectionValue(overview, draftSettings, 'suppliers', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'notifications' ? (
        <SectionCard title="Notificacoes" subtitle="Alertas, canais e antecedencia." icon={<ToggleRight size={18} />}>
          <div className="settings-grid">
            {notificationFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="notifications"
                field={field}
                value={getSectionValue(overview, draftSettings, 'notifications', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'security' ? (
        <SectionCard title="Seguranca" subtitle="Sessao, autenticacao e logs." icon={<ShieldCheck size={18} />}>
          <div className="settings-grid">
            {securityFields.map((field) => (
              <FieldRenderer
                key={field.key}
                section="security"
                field={field}
                value={getSectionValue(overview, draftSettings, 'security', field.key)}
                onChange={(section, key, nextValue) =>
                  setDraftSettings((current) => ({
                    ...current,
                    [section]: { ...(current[section] ?? {}), [key]: nextValue }
                  }))
                }
              />
            ))}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'reference' ? (
        <>
          <SectionCard
            title="Tipos de dados de referencia"
            subtitle="Categorias compartilhadas entre modulos."
            icon={<Search size={18} />}
            actions={
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  setReferenceEditor({
                    mode: 'type',
                    name: '',
                    code: '',
                    description: '',
                    module: '',
                    displayOrder: '0',
                    isActive: true,
                    isSystem: false
                  })
                }
              >
                <Plus size={14} />
                Novo tipo
              </Button>
            }
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {overview?.referenceDataTypes.map((type) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() =>
                    setReferenceEditor({
                      mode: 'type',
                      id: type.id,
                      name: type.name,
                      code: type.code,
                      description: type.description ?? '',
                      module: type.module ?? '',
                      displayOrder: '0',
                      isActive: true,
                      isSystem: type.isSystem
                    })
                  }
                  style={{
                    border: '1px solid var(--border-subtle)',
                    background: 'var(--surface)',
                    borderRadius: 999,
                    padding: '10px 14px',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    gap: 8,
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{type.name}</span>
                  <span className="priority-badge priority-medium" style={{ fontSize: '0.65rem' }}>
                    {type.itemCount ?? 0}
                  </span>
                </button>
              ))}
            </div>
          </SectionCard>

          <SectionCard title="Dados de referencia" subtitle="Cadastrar, editar, ativar e inativar itens." icon={<Search size={18} />}>
            <FilterBar
              actions={
                <Button
                  variant="secondary"
                  onClick={() =>
                    setReferenceEditor({
                      mode: 'item',
                      typeCode: overview?.referenceDataTypes[0]?.code ?? '',
                      name: '',
                      code: '',
                      description: '',
                      module: '',
                      displayOrder: '0',
                      isActive: true,
                      isSystem: false
                    })
                  }
                >
                  <Plus size={14} />
                  Novo item
                </Button>
              }
            >
              <Input label="Buscar" value={referenceSearch} onChange={(event) => setReferenceSearch(event.target.value)} placeholder="Nome, codigo ou descricao" />
              <Select
                label="Tipo"
                value={referenceTypeFilter}
                onChange={(event) => setReferenceTypeFilter(event.target.value)}
                placeholder="Todos"
                options={overview?.referenceDataTypes.map((type) => ({ value: type.code, label: type.name })) ?? []}
              />
              <Select
                label="Status"
                value={referenceActiveFilter}
                onChange={(event) => setReferenceActiveFilter(event.target.value)}
                options={[
                  { value: '', label: 'Todos' },
                  { value: 'true', label: 'Ativos' },
                  { value: 'false', label: 'Inativos' }
                ]}
              />
            </FilterBar>

            <DataTable
              rows={referenceData}
              rowKey={(row) => row.id}
              loading={overviewQuery.isLoading}
              emptyMessage="Nenhum dado de referencia encontrado."
              columns={[
                { key: 'typeName', title: 'Tipo', render: (row) => row.typeName },
                { key: 'name', title: 'Nome', render: (row) => <strong>{row.name}</strong> },
                { key: 'code', title: 'Codigo', render: (row) => <code>{row.code}</code> },
                { key: 'module', title: 'Modulo', render: (row) => row.module ?? '-' },
                {
                  key: 'displayOrder',
                  title: 'Ordem',
                  width: '90px',
                  render: (row) => row.displayOrder
                },
                {
                  key: 'status',
                  title: 'Status',
                  width: '110px',
                  render: (row) => (
                    <StatusBadge label={row.isActive ? 'Ativo' : 'Inativo'} tone={row.isActive ? 'green' : 'gray'} />
                  )
                },
                {
                  key: 'actions',
                  title: 'Acoes',
                  width: '180px',
                  render: (row) => (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          setReferenceEditor({
                            mode: 'item',
                            id: row.id,
                            typeCode: row.typeCode,
                            name: row.name,
                            code: row.code,
                            description: row.description ?? '',
                            module: row.module ?? '',
                            displayOrder: normalizeText(row.displayOrder),
                            isActive: row.isActive,
                            isSystem: false
                          })
                        }
                      >
                        <SquarePen size={14} />
                        Editar
                      </Button>
                      <Button
                        variant={row.isActive ? 'secondary' : 'primary'}
                        size="sm"
                        onClick={() => void handleToggleReferenceStatus(row)}
                      >
                        {row.isActive ? <Trash2 size={14} /> : <ToggleLeft size={14} />}
                        {row.isActive ? 'Inativar' : 'Ativar'}
                      </Button>
                    </div>
                  )
                }
              ]}
            />
          </SectionCard>
        </>
      ) : null}

      {activeTab === 'access' ? (
        <SectionCard title="Usuarios e permissoes" subtitle="Perfis e regras de acesso." icon={<ShieldCheck size={18} />}>
          <div style={{ display: 'grid', gap: 16 }}>
            <Select
              label="Perfil"
              value={selectedRoleId}
              onChange={(event) => {
                const nextRoleId = event.target.value;
                setSelectedRoleId(nextRoleId);
                const nextRole = overview?.accessControl.roles.find((role) => role.id === nextRoleId);
                setSelectedPermissions(nextRole?.permissions ?? []);
              }}
              options={overview?.accessControl.roles.map((role) => ({
                value: role.id,
                label: `${role.name}${role.description ? ` - ${role.description}` : ''}`
              })) ?? []}
            />

            <div
              style={{
                border: '1px solid var(--border-subtle)',
                borderRadius: 14,
                padding: 16,
                background: 'var(--surface-soft)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
                <div>
                  <h4 style={{ margin: 0 }}>{currentRole?.name ?? 'Perfil nao selecionado'}</h4>
                  <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                    Ajuste as permissoes por modulo e operacao.
                  </p>
                </div>
                {isSuperAdmin ? (
                  <Button variant="secondary" size="sm" onClick={() => void handleSaveRolePermissions()}>
                    <Save size={14} />
                    Salvar permissoes
                  </Button>
                ) : null}
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: 10
                }}
              >
                {(overview?.accessControl.permissions ?? []).map((permission) => {
                  const checked = selectedPermissions.includes(permission.code);
                  return (
                    <label
                      key={permission.id}
                      style={{
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: 10,
                        padding: 12,
                        borderRadius: 12,
                        border: '1px solid var(--border-subtle)',
                        background: checked ? 'var(--primary-subtle)' : 'var(--surface)'
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={!isSuperAdmin}
                        onChange={(event) => {
                          setSelectedPermissions((current) =>
                            event.target.checked
                              ? Array.from(new Set([...current, permission.code]))
                              : current.filter((code) => code !== permission.code)
                          );
                        }}
                        style={{ width: 16, height: 16, accentColor: 'var(--primary)', marginTop: 2 }}
                      />
                      <span>
                        <span style={{ display: 'block', fontWeight: 600, fontSize: '0.88rem' }}>{permission.code}</span>
                        {permission.description ? (
                          <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {permission.description}
                          </span>
                        ) : null}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'integrations' ? (
        <SectionCard title="Integracoes" subtitle="Credenciais, teste e logs basicos." icon={<Layers3 size={18} />}>
          <div style={{ display: 'grid', gap: 16 }}>
            {(overview?.integrations ?? []).map((integration) => {
              const draft = integrationDrafts[integration.id] ?? {
                id: integration.id,
                name: integration.name,
                provider: integration.provider ?? '',
                environment: integration.environment,
                status: integration.status,
                endpointUrl: integration.endpointUrl ?? '',
                credentialsText: '',
                metadataText: integration.metadata ? JSON.stringify(integration.metadata, null, 2) : '',
                isActive: integration.isActive
              };

              return (
                <Card key={integration.id} title={integration.name} subtitle={integration.code}>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: 12,
                      marginTop: 12
                    }}
                  >
                    <Input
                      label="Nome"
                      value={draft.name}
                      onChange={(event) =>
                        setIntegrationDrafts((current) => ({
                          ...current,
                          [integration.id]: { ...draft, name: event.target.value }
                        }))
                      }
                    />
                    <Input
                      label="Fornecedor"
                      value={draft.provider ?? ''}
                      onChange={(event) =>
                        setIntegrationDrafts((current) => ({
                          ...current,
                          [integration.id]: { ...draft, provider: event.target.value }
                        }))
                      }
                    />
                    <Select
                      label="Ambiente"
                      value={draft.environment}
                      onChange={(event) =>
                        setIntegrationDrafts((current) => ({
                          ...current,
                          [integration.id]: { ...draft, environment: event.target.value }
                        }))
                      }
                      options={integrationOptions.environment}
                    />
                    <Select
                      label="Status"
                      value={draft.status}
                      onChange={(event) =>
                        setIntegrationDrafts((current) => ({
                          ...current,
                          [integration.id]: { ...draft, status: event.target.value }
                        }))
                      }
                      options={integrationOptions.status}
                    />
                    <Input
                      label="Endpoint"
                      value={draft.endpointUrl ?? ''}
                      onChange={(event) =>
                        setIntegrationDrafts((current) => ({
                          ...current,
                          [integration.id]: { ...draft, endpointUrl: event.target.value }
                        }))
                      }
                      placeholder="https://api.exemplo.com"
                    />
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        paddingTop: 28
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={draft.isActive}
                        onChange={(event) =>
                          setIntegrationDrafts((current) => ({
                            ...current,
                            [integration.id]: { ...draft, isActive: event.target.checked }
                          }))
                        }
                        style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
                      />
                      <span>Ativa</span>
                    </label>
                  </div>

                  <div style={{ display: 'grid', gap: 12, marginTop: 14 }}>
                    <div className="field">
                      <label htmlFor={`cred-${integration.id}`}>Credenciais (JSON)</label>
                      <textarea
                        id={`cred-${integration.id}`}
                        rows={4}
                        value={draft.credentialsText}
                        onChange={(event) =>
                          setIntegrationDrafts((current) => ({
                            ...current,
                            [integration.id]: { ...draft, credentialsText: event.target.value }
                          }))
                        }
                        placeholder='{"token":"...","apiKey":"..."}'
                      />
                    </div>
                    <div className="field">
                      <label htmlFor={`meta-${integration.id}`}>Metadados (JSON)</label>
                      <textarea
                        id={`meta-${integration.id}`}
                        rows={4}
                        value={draft.metadataText}
                        onChange={(event) =>
                          setIntegrationDrafts((current) => ({
                            ...current,
                            [integration.id]: { ...draft, metadataText: event.target.value }
                          }))
                        }
                        placeholder='{"notes":"..."}'
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
                    <Button variant="secondary" onClick={() => void handleSaveIntegration(integration.id)}>
                      <Save size={14} />
                      Salvar credenciais
                    </Button>
                    <Button variant="secondary" onClick={() => void handleTestIntegration(integration.id)}>
                      <TestTube2 size={14} />
                      Testar conexao
                    </Button>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <StatusBadge label={integration.status} tone={integration.status === 'ATIVA' ? 'green' : integration.status === 'ERRO' ? 'red' : 'gray'} />
                      {integration.lastTestedAt ? (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                          Ultimo teste: {formatDateTime(integration.lastTestedAt)}
                        </span>
                      ) : null}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>
        </SectionCard>
      ) : null}

      {activeTab === 'audit' ? (
        <SectionCard title="Auditoria e historico" subtitle="Registros das alteracoes realizadas no modulo." icon={<History size={18} />}>
          <FilterBar
            actions={
              <Button variant="secondary" onClick={() => setAuditAction('')}>
                Limpar
              </Button>
            }
          >
            <Input label="Acao" value={auditAction} onChange={(event) => setAuditAction(event.target.value)} placeholder="Ex.: SETTINGS_UPDATED" />
          </FilterBar>

          {auditQuery.isError ? (
            <Alert
              variant="danger"
              message={getApiErrorMessage(auditQuery.error)}
              action={
                <Button variant="secondary" size="sm" onClick={() => void auditQuery.refetch()}>
                  Tentar novamente
                </Button>
              }
            />
          ) : null}

          <DataTable
            rows={auditQuery.data?.items ?? []}
            rowKey={(row) => row.id}
            loading={auditQuery.isLoading}
            emptyMessage="Nenhum historico encontrado."
            columns={[
              {
                key: 'createdAt',
                title: 'Data / hora',
                width: '170px',
                render: (row) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem' }}>{formatDateTime(row.createdAt)}</span>
              },
              {
                key: 'actor',
                title: 'Usuario',
                render: (row) => row.actor?.fullName ?? 'Sistema'
              },
              {
                key: 'action',
                title: 'Acao',
                render: (row) => <code>{normalizeText(row.action)}</code>
              },
              {
                key: 'resource',
                title: 'Modulo',
                render: (row) => normalizeText(row.resource)
              },
              {
                key: 'severity',
                title: 'Severidade',
                width: '120px',
                render: (row) => {
                  const severity = normalizeText(row.severity);
                  return <StatusBadge label={severity} tone={severity === 'HIGH' ? 'red' : 'gray'} />;
                }
              }
            ]}
          />

          <Pagination meta={auditQuery.data?.meta} loading={auditQuery.isLoading} onPageChange={setPage} />
        </SectionCard>
      ) : null}

      <Modal open={restoreModalOpen} title="Restaurar padrao" onClose={() => setRestoreModalOpen(false)}>
        <div style={{ display: 'grid', gap: 12 }}>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Esta acao redefine os parametros padrao da plataforma. Informar um motivo ajuda a manter a trilha de auditoria.
          </p>
          <div className="field">
            <label htmlFor="restore-reason">Motivo</label>
            <textarea
              id="restore-reason"
              rows={4}
              value={restoreReason}
              onChange={(event) => setRestoreReason(event.target.value)}
              placeholder="Explique por que os padroes estao sendo restaurados"
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="secondary" onClick={() => setRestoreModalOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void handleRestore()}>Confirmar restauracao</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(referenceEditor)}
        title={referenceEditor?.mode === 'type' ? 'Editar tipo de referencia' : 'Editar dado de referencia'}
        onClose={() => setReferenceEditor(null)}
      >
        {referenceEditor ? (
          <div style={{ display: 'grid', gap: 12 }}>
            {referenceEditor.mode === 'item' ? (
              <Select
                label="Tipo"
                value={referenceEditor.typeCode ?? ''}
                onChange={(event) => setReferenceEditor((current) => (current ? { ...current, typeCode: event.target.value } : current))}
                options={overview?.referenceDataTypes.map((type) => ({ value: type.code, label: type.name })) ?? []}
              />
            ) : null}
            <Input
              label="Nome"
              value={referenceEditor.name}
              onChange={(event) => setReferenceEditor((current) => (current ? { ...current, name: event.target.value } : current))}
            />
            <Input
              label="Codigo"
              value={referenceEditor.code}
              onChange={(event) => setReferenceEditor((current) => (current ? { ...current, code: event.target.value } : current))}
            />
            <Input
              label="Modulo"
              value={referenceEditor.module}
              onChange={(event) => setReferenceEditor((current) => (current ? { ...current, module: event.target.value } : current))}
            />
            <div className="field">
              <label htmlFor="reference-description">Descricao</label>
              <textarea
                id="reference-description"
                rows={3}
                value={referenceEditor.description}
                onChange={(event) => setReferenceEditor((current) => (current ? { ...current, description: event.target.value } : current))}
              />
            </div>
            {referenceEditor.mode === 'item' ? (
              <Input
                label="Ordem de exibicao"
                type="number"
                value={referenceEditor.displayOrder}
                onChange={(event) =>
                  setReferenceEditor((current) => (current ? { ...current, displayOrder: event.target.value } : current))
                }
              />
            ) : null}
            <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input
                type="checkbox"
                checked={referenceEditor.mode === 'type' ? referenceEditor.isSystem : referenceEditor.isActive}
                onChange={(event) =>
                  setReferenceEditor((current) =>
                    current
                      ? current.mode === 'type'
                        ? { ...current, isSystem: event.target.checked }
                        : { ...current, isActive: event.target.checked }
                      : current
                  )
                }
                style={{ width: 16, height: 16, accentColor: 'var(--primary)' }}
              />
              <span>{referenceEditor.mode === 'type' ? 'Tipo do sistema' : 'Ativo'}</span>
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button variant="secondary" onClick={() => setReferenceEditor(null)}>
                Cancelar
              </Button>
              <Button onClick={() => void handleSaveReference()}>Salvar</Button>
            </div>
          </div>
        ) : null}
      </Modal>
    </section>
  );
}
