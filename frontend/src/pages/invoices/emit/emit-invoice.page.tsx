import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useClients, useClientById } from '@/features/clients/api/clients.api';
import { useContracts } from '@/features/contracts/api/contracts.api';
import { useEmitInvoice } from '@/features/invoices/api/invoices.api';
import { useServiceOrderById, useServiceOrders } from '@/features/service-orders/api/service-orders.api';
import { useUsers } from '@/features/users/api/users.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  StatusBadge
} from '@/shared/ui';

import '../../pages.css';
import '../invoices.css';
import {
  INVOICE_DRAFT_STORAGE_KEY,
  attachmentCategoryOptions,
  companyProfile,
  computeInvoiceNetValue,
  createEmptyInvoiceDraft,
  createId,
  documentTypeOptions,
  fiscalStatusOptions,
  formatCurrencyBRL,
  formatDateTimeBR,
  formatMoneyInput,
  parseMoney,
  paymentMethodOptions,
  sectorOptions,
  transportServiceOptions,
  type InvoiceAttachmentDraft,
  type InvoiceDraftState,
  type InvoiceDocumentType,
  type InvoiceHistoryItem,
  type InvoiceItemDraft,
  type InvoiceTabKey
} from '../invoice-workspace';

type AttachedFile = {
  id: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  category: InvoiceAttachmentDraft['category'];
};

const tabs: Array<{ key: InvoiceTabKey; label: string }> = [
  { key: 'geral', label: 'Geral' },
  { key: 'emitente', label: 'Emitente' },
  { key: 'tomador', label: 'Tomador' },
  { key: 'servico', label: 'Servico' },
  { key: 'itens', label: 'Itens' },
  { key: 'impostos', label: 'Impostos' },
  { key: 'financeiro', label: 'Financeiro' },
  { key: 'anexos', label: 'Anexos' },
  { key: 'historico', label: 'Historico' },
  { key: 'integracao', label: 'Integracao' }
];

function loadDraft(): InvoiceDraftState {
  if (typeof window === 'undefined') {
    return createEmptyInvoiceDraft();
  }

  try {
    const raw = window.localStorage.getItem(INVOICE_DRAFT_STORAGE_KEY);
    if (!raw) {
      return createEmptyInvoiceDraft();
    }

    const parsed = JSON.parse(raw) as Partial<InvoiceDraftState> | null;
    if (!parsed) {
      return createEmptyInvoiceDraft();
    }

    const defaults = createEmptyInvoiceDraft();

    return {
      ...defaults,
      ...parsed,
      general: { ...defaults.general, ...parsed.general },
      issuer: { ...defaults.issuer, ...parsed.issuer },
      recipient: { ...defaults.recipient, ...parsed.recipient },
      service: { ...defaults.service, ...parsed.service },
      taxes: { ...defaults.taxes, ...parsed.taxes },
      finance: { ...defaults.finance, ...parsed.finance },
      integration: { ...defaults.integration, ...parsed.integration },
      items: parsed.items?.length ? parsed.items : defaults.items,
      attachments: parsed.attachments?.length ? parsed.attachments : defaults.attachments,
      history: parsed.history?.length ? parsed.history : defaults.history
    };
  } catch {
    return createEmptyInvoiceDraft();
  }
}

function mergeItem(item: InvoiceItemDraft): number {
  const quantity = parseMoney(item.quantity || '0');
  const unitValue = parseMoney(item.unitValue || '0');
  const discount = parseMoney(item.discount || '0');
  const addition = parseMoney(item.addition || '0');

  return quantity * unitValue - discount + addition;
}

function updateHistory(history: InvoiceHistoryItem[], title: string, detail: string): InvoiceHistoryItem[] {
  return [
    {
      id: createId(),
      title,
      detail,
      at: new Date().toISOString()
    },
    ...history
  ];
}

function deriveFiscalStatusLabel(status: InvoiceDraftState['general']['invoiceStatus']): string {
  return fiscalStatusOptions.find((option) => option.value === status)?.label ?? status;
}

export function EmitInvoicePage(): React.JSX.Element {
  const navigate = useNavigate();
  const emitMutation = useEmitInvoice();
  const [activeTab, setActiveTab] = useState<InvoiceTabKey>('geral');
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [clientSearch, setClientSearch] = useState('');
  const [serviceOrderSearch, setServiceOrderSearch] = useState('');
  const [contractSearch, setContractSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [form, setForm] = useState<InvoiceDraftState>(() => loadDraft());

  const clientDetailQuery = useClientById(form.general.clientId);
  const serviceOrderDetailQuery = useServiceOrderById(form.general.serviceOrderId);
  const clientsQuery = useClients({ page: 1, limit: 50, search: clientSearch || undefined });
  const serviceOrdersQuery = useServiceOrders({ page: 1, limit: 50, status: 'COMPLETED', search: serviceOrderSearch || undefined });
  const contractsQuery = useContracts({ page: 1, limit: 50, search: contractSearch || undefined });
  const usersQuery = useUsers({ page: 1, limit: 50, search: userSearch || undefined });

  useEffect(() => {
    try {
      window.localStorage.setItem(INVOICE_DRAFT_STORAGE_KEY, JSON.stringify(form));
    } catch {
      // Draft autosave should never block the editor.
    }
  }, [form]);

  useEffect(() => {
    const serviceOrder = serviceOrderDetailQuery.data;
    if (!serviceOrder) return;

    setForm((prev) => {
      const next = { ...prev };
      if (serviceOrder.client?.id) {
        next.general.clientId = serviceOrder.client.id;
        next.recipient.name = serviceOrder.client.name ?? next.recipient.name;
        next.recipient.taxId = serviceOrder.client.taxId ?? next.recipient.taxId;
        next.recipient.email = serviceOrder.client.email ?? next.recipient.email;
        next.recipient.phone = serviceOrder.client.phone ?? serviceOrder.client.mobile ?? next.recipient.phone;
        next.recipient.contactPerson = serviceOrder.client.contactName ?? next.recipient.contactPerson;
        next.recipient.city = serviceOrder.client.city ?? next.recipient.city;
        next.recipient.state = serviceOrder.client.state ?? next.recipient.state;
      }

      next.service.description = serviceOrder.description || next.service.description;
      const categoryName = serviceOrder.serviceType?.categoryName ?? '';
      next.service.sector = categoryName.toUpperCase().includes('TRANSP')
        ? 'TRANSPORTES E LOGISTICA'
        : next.service.sector;
      next.general.contractId = next.general.contractId || '';
      next.general.externalReference = next.general.externalReference || `OS-${serviceOrder.orderNumber}`;

      return next;
    });
  }, [serviceOrderDetailQuery.data]);

  useEffect(() => {
    const client = clientDetailQuery.data;
    if (!client) return;

    setForm((prev) => {
      const next = { ...prev };
      next.recipient.name = client.legalName ?? client.name ?? next.recipient.name;
      next.recipient.taxId = client.taxId ?? next.recipient.taxId;
      next.recipient.email = client.email ?? next.recipient.email;
      next.recipient.phone = client.phone ?? next.recipient.phone;
      next.recipient.contactPerson = client.contactName ?? next.recipient.contactPerson;

      const primaryAddress = client.addresses.find((address) => address.isPrimary) ?? client.addresses[0];
      if (primaryAddress) {
        next.recipient.address = primaryAddress.street ?? next.recipient.address;
        next.recipient.number = primaryAddress.number ?? next.recipient.number;
        next.recipient.district = primaryAddress.district ?? next.recipient.district;
        next.recipient.city = primaryAddress.city ?? next.recipient.city;
        next.recipient.state = primaryAddress.state ?? next.recipient.state;
        next.recipient.zipCode = primaryAddress.zipCode ?? next.recipient.zipCode;
      }

      return next;
    });
  }, [clientDetailQuery.data]);

  const selectedServiceOrder = serviceOrderDetailQuery.data;
  const selectedClient = clientDetailQuery.data;

  const clientOptions = clientsQuery.data?.items ?? [];
  const serviceOrderOptions = serviceOrdersQuery.data?.items ?? [];
  const contractOptions = contractsQuery.data?.items ?? [];
  const userOptions = usersQuery.data?.items ?? [];

  const itemTotals = useMemo(() => {
    const subtotal = form.items.reduce((sum, item) => sum + mergeItem(item), 0);
    const discount = parseMoney(form.finance.discountValue);
    const addition = parseMoney(form.finance.additionValue);
    const tax = parseMoney(form.finance.taxValue);
    const retentions = parseMoney(form.finance.retentionsValue);
    const net = computeInvoiceNetValue(subtotal, discount, addition, tax, retentions);

    return {
      subtotal,
      discount,
      addition,
      tax,
      retentions,
      net
    };
  }, [form.finance.additionValue, form.finance.discountValue, form.finance.retentionsValue, form.finance.taxValue, form.items]);

  useEffect(() => {
    setForm((prev) => {
      const grossValue = formatMoneyInput(itemTotals.subtotal);
      const taxValue = formatMoneyInput(itemTotals.tax);
      const netValue = formatMoneyInput(itemTotals.net);
      const serviceTotalValue = formatMoneyInput(itemTotals.subtotal);

      if (
        prev.finance.grossValue === grossValue &&
        prev.finance.taxValue === taxValue &&
        prev.finance.netValue === netValue &&
        prev.service.totalValue === serviceTotalValue
      ) {
        return prev;
      }

      return {
        ...prev,
        finance: {
          ...prev.finance,
          grossValue,
          taxValue,
          netValue
        },
        service: {
          ...prev.service,
          totalValue: serviceTotalValue
        },
        taxes: {
          ...prev.taxes,
          baseCalculation: grossValue,
          taxValue
        }
      };
    });
  }, [itemTotals.net, itemTotals.subtotal, itemTotals.tax]);

  const attachHistory = (title: string, detail: string): void => {
    setForm((prev) => ({
      ...prev,
      history: updateHistory(prev.history, title, detail)
    }));
  };

  const updateSection = <T extends keyof InvoiceDraftState>(section: T, patch: Partial<InvoiceDraftState[T]>): void => {
    setForm((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        ...patch
      }
    }));
  };

  const updateItem = (id: string, patch: Partial<InvoiceItemDraft>): void => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === id ? { ...item, ...patch } : item))
    }));
  };

  const addItem = (): void => {
    setForm((prev) => ({
      ...prev,
      items: [
        ...prev.items,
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
      ]
    }));
    attachHistory('Item adicionado', 'Novo item foi incluído na nota em edição.');
  };

  const duplicateItem = (id: string): void => {
    setForm((prev) => {
      const item = prev.items.find((current) => current.id === id);
      if (!item) return prev;

      const duplicated = { ...item, id: createId() };
      return {
        ...prev,
        items: [...prev.items, duplicated]
      };
    });
    attachHistory('Item duplicado', 'Um item foi duplicado para acelerar o preenchimento.');
  };

  const removeItem = (id: string): void => {
    setForm((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.id !== id)
    }));
    attachHistory('Item removido', 'Um item foi removido da nota em edição.');
  };

  const addAttachment = (file: File, category: InvoiceAttachmentDraft['category']): void => {
    const attachment: AttachedFile = {
      id: createId(),
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      sizeBytes: file.size,
      category
    };

    setForm((prev) => ({
      ...prev,
      attachments: [...prev.attachments, attachment]
    }));
    attachHistory('Anexo adicionado', `${file.name} foi vinculado como ${category}.`);
  };

  const handleDraftSave = (): void => {
    attachHistory('Rascunho salvo', 'Os dados atuais foram preservados localmente.');
    setDraftNotice('Rascunho salvo localmente. A edicao sera restaurada ao reabrir a tela.');
  };

  const handleDraftReset = (): void => {
    if (typeof window !== 'undefined' && !window.confirm('Limpar a edicao atual?')) {
      return;
    }

    const next = createEmptyInvoiceDraft();
    setForm(next);
    setActiveTab('geral');
    setValidationMessage(null);
    setDraftNotice('Rascunho limpo e preparado para um novo preenchimento.');
    try {
      window.localStorage.removeItem(INVOICE_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  };

  const handleEmit = async (): Promise<void> => {
    setValidationMessage(null);

    const issues: string[] = [];
    if (!form.general.serviceOrderId) issues.push('Selecione uma ordem de servico.');
    if (!form.recipient.name.trim()) issues.push('Preencha os dados do tomador.');
    if (!form.recipient.taxId.trim()) issues.push('Informe CPF/CNPJ do tomador.');
    if (!form.service.description.trim() && !form.items.some((item) => item.description.trim())) {
      issues.push('Descreva o servico ou inclua itens.');
    }
    if (itemTotals.subtotal <= 0) issues.push('O valor bruto precisa ser maior que zero.');
    if (!form.general.competenceDate) issues.push('Informe a data de competencia.');
    if (selectedServiceOrder && selectedServiceOrder.status !== 'COMPLETED') {
      issues.push('A OS precisa estar concluida para emitir a nota.');
    }

    if (issues.length > 0) {
      setValidationMessage(issues.join(' '));
      setActiveTab('geral');
      return;
    }

    const invoice = await emitMutation.mutateAsync({
      serviceOrderId: form.general.serviceOrderId,
      issueDate: form.general.issueDate ? `${form.general.issueDate}T00:00:00.000Z` : undefined,
      dueDate: form.finance.dueDate ? `${form.finance.dueDate}T00:00:00.000Z` : undefined,
      description: form.service.description || form.general.internalNotes || undefined,
      grossAmount: itemTotals.subtotal,
      discountAmount: itemTotals.discount,
      taxAmount: itemTotals.tax,
      series: form.general.series,
      externalReference: form.general.externalReference || undefined
    });

    try {
      window.localStorage.removeItem(INVOICE_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }

    attachHistory('Nota emitida', `Nota ${String((invoice as { displayNumber?: string }).displayNumber ?? '')} foi emitida com sucesso.`);
    void navigate(`${appRoutes.invoices}/${invoice.id}`);
  };

  const rowCount = form.items.length;
  const attachmentCount = form.attachments.length;
  const historyCount = form.history.length;
  const financialStatus = form.finance.status;

  return (
    <section className="invoice-page">
      <PageHeader
        eyebrow="Financeiro"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Notas Fiscais', to: appRoutes.invoices },
              { label: 'Emitir Nota' }
            ]}
          />
        }
        title="Emissao de Notas"
        subtitle="Controle de notas fiscais, faturas e documentos vinculados aos servicos prestados."
        actions={
          <div className="invoice-toolbar__actions">
            <Button variant="secondary" onClick={handleDraftSave}>
              Salvar edicao
            </Button>
            <Button onClick={() => void handleEmit()} disabled={emitMutation.isPending}>
              {emitMutation.isPending ? 'Emitindo...' : 'Emitir nota'}
            </Button>
            <Button variant="secondary" onClick={handleDraftReset}>
              Limpar
            </Button>
            <Button variant="secondary" disabled>
              Gerar PDF
            </Button>
            <Button variant="secondary" disabled>
              Baixar XML
            </Button>
            <Button variant="secondary" disabled>
              Enviar por e-mail
            </Button>
          </div>
        }
      />

      <div className="invoice-summary-grid">
        <div className="invoice-metric">
          <span className="invoice-metric__label">Documento</span>
          <strong className="invoice-metric__value">{form.general.documentType}</strong>
          <span className="invoice-metric__hint">Tipo selecionado para a nota.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Status fiscal</span>
          <strong className="invoice-metric__value">{deriveFiscalStatusLabel(form.general.invoiceStatus)}</strong>
          <span className="invoice-metric__hint">Fluxo fiscal validado pelo backend.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Status financeiro</span>
          <strong className="invoice-metric__value">{financialStatus}</strong>
          <span className="invoice-metric__hint">Pagamento e vencimento.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Valor bruto</span>
          <strong className="invoice-metric__value">{formatCurrencyBRL(itemTotals.subtotal)}</strong>
          <span className="invoice-metric__hint">Somado pelos itens.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Liq. estimado</span>
          <strong className="invoice-metric__value">{formatCurrencyBRL(itemTotals.net)}</strong>
          <span className="invoice-metric__hint">Descontos, acrescimos e tributos.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Itens</span>
          <strong className="invoice-metric__value">{rowCount}</strong>
          <span className="invoice-metric__hint">Produtos e servicos adicionados.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Anexos</span>
          <strong className="invoice-metric__value">{attachmentCount}</strong>
          <span className="invoice-metric__hint">Arquivos vinculados ao documento.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Historico</span>
          <strong className="invoice-metric__value">{historyCount}</strong>
          <span className="invoice-metric__hint">Rastreabilidade do editor.</span>
        </div>
      </div>

      {draftNotice ? (
        <Alert
          variant="info"
          title="Rascunho local"
          message={draftNotice}
          action={<Button variant="secondary" size="sm" onClick={() => setDraftNotice(null)}>Fechar</Button>}
        />
      ) : null}

      {validationMessage ? <Alert variant="danger" title="Verifique os campos" message={validationMessage} /> : null}

      {emitMutation.isError ? (
        <Alert
          variant="danger"
          title="Falha ao emitir"
          message={getApiErrorMessage(emitMutation.error)}
          action={<Button variant="secondary" size="sm" onClick={() => void emitMutation.reset()}>Limpar erro</Button>}
        />
      ) : null}

      <Card>
        <div className="invoice-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              className={`invoice-tab ${activeTab === tab.key ? 'is-active' : ''}`}
              type="button"
              onClick={() => setActiveTab(tab.key)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      <Card>
        {activeTab === 'geral' && (
          <div className="invoice-panel">
            <div className="invoice-columns-2">
              <Select
                label="Tipo de documento"
                value={form.general.documentType}
                onChange={(e) => updateSection('general', { documentType: e.target.value as InvoiceDocumentType })}
                options={documentTypeOptions}
              />
              <Select
                label="Status da nota"
                value={form.general.invoiceStatus}
                onChange={(e) => updateSection('general', { invoiceStatus: e.target.value as InvoiceDraftState['general']['invoiceStatus'] })}
                options={fiscalStatusOptions}
              />
            </div>
            <div className="invoice-columns-3">
              <Input label="Serie" value={form.general.series} onChange={(e) => updateSection('general', { series: e.target.value })} />
              <Input label="Data de emissao" type="date" value={form.general.issueDate} onChange={(e) => updateSection('general', { issueDate: e.target.value })} />
              <Input label="Data de competencia" type="month" value={form.general.competenceDate} onChange={(e) => updateSection('general', { competenceDate: e.target.value })} />
            </div>
            <div className="invoice-columns-2">
              <Input
                label="Natureza da operacao"
                value={form.general.natureOfOperation}
                onChange={(e) => updateSection('general', { natureOfOperation: e.target.value })}
              />
              <Input
                label="Finalidade"
                value={form.general.purpose}
                onChange={(e) => updateSection('general', { purpose: e.target.value })}
              />
            </div>
            <div className="invoice-columns-3">
              <Input
                label="Ordem de servico"
                value={form.general.serviceOrderId}
                onChange={(e) => updateSection('general', { serviceOrderId: e.target.value })}
                placeholder="UUID ou selecione abaixo"
              />
              <Input
                label="Contrato vinculado"
                value={form.general.contractId}
                onChange={(e) => updateSection('general', { contractId: e.target.value })}
                placeholder="UUID do contrato"
              />
              <Input
                label="Responsavel pela emissao"
                value={form.general.responsibleId}
                onChange={(e) => updateSection('general', { responsibleId: e.target.value })}
                placeholder="UUID do usuario"
              />
            </div>
            <Input
              label="Buscar responsavel"
              placeholder="Nome ou e-mail"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
            <div className="invoice-columns-2">
              <Input
                label="Referencia externa"
                value={form.general.externalReference}
                onChange={(e) => updateSection('general', { externalReference: e.target.value })}
                placeholder="OS, contrato ou protocolo"
              />
              <Input
                label="Observacoes internas"
                value={form.general.internalNotes}
                onChange={(e) => updateSection('general', { internalNotes: e.target.value })}
                placeholder="Anotacoes do fiscal / financeiro"
              />
            </div>
            <div className="invoice-columns-4">
              <div>
                <label className="field-label">Ordem de servico sugerida</label>
              <Select
                defaultValue=""
                onChange={(e) => {
                  updateSection('general', { serviceOrderId: e.target.value });
                  setServiceOrderSearch('');
                }}
                  options={serviceOrderOptions.map((serviceOrder) => ({
                    value: serviceOrder.id,
                    label: `#${serviceOrder.orderNumber} - ${serviceOrder.title}`
                  }))}
                />
              </div>
              <div>
                <label className="field-label">Cliente sugerido</label>
              <Select
                defaultValue=""
                onChange={(e) => updateSection('general', { clientId: e.target.value })}
                options={clientOptions.map((client) => ({
                  value: client.id,
                  label: `${client.name} - ${client.taxId}`
                  }))}
                />
              </div>
              <div>
                <label className="field-label">Contrato sugerido</label>
              <Select
                defaultValue=""
                onChange={(e) => updateSection('general', { contractId: e.target.value })}
                options={contractOptions.map((contract) => ({
                  value: contract.id,
                  label: `${contract.code} - ${contract.title}`
                  }))}
                />
              </div>
              <div>
                <label className="field-label">Responsavel sugerido</label>
              <Select
                defaultValue=""
                onChange={(e) => updateSection('general', { responsibleId: e.target.value })}
                options={userOptions.map((user) => ({
                  value: user.id,
                  label: `${user.fullName} - ${user.email}`
                  }))}
                />
              </div>
            </div>
            <div className="invoice-warning">
              <strong>Nota:</strong> os campos fiscais sao validados pelo backend. A emissao segue as regras cadastrais,
              a OS concluida e as configuracoes fiscais da plataforma.
            </div>
          </div>
        )}

        {activeTab === 'emitente' && (
          <div className="invoice-panel">
            <div className="invoice-columns-2">
              <Input label="Razao social" value={form.issuer.companyName} onChange={(e) => updateSection('issuer', { companyName: e.target.value })} />
              <Input label="CNPJ" value={form.issuer.taxId} onChange={(e) => updateSection('issuer', { taxId: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Inscricao municipal" value={form.issuer.municipalRegistration} onChange={(e) => updateSection('issuer', { municipalRegistration: e.target.value })} />
              <Input label="Inscricao estadual" value={form.issuer.stateRegistration} onChange={(e) => updateSection('issuer', { stateRegistration: e.target.value })} />
              <Input label="Regime tributario" value={form.issuer.taxRegime} onChange={(e) => updateSection('issuer', { taxRegime: e.target.value })} />
            </div>
            <div className="invoice-columns-2">
              <Input label="Endereco" value={form.issuer.address} onChange={(e) => updateSection('issuer', { address: e.target.value })} />
              <Input label="Cidade/UF" value={`${form.issuer.city}/${form.issuer.state}`} readOnly />
            </div>
            <div className="invoice-columns-3">
              <Input label="CEP" value={form.issuer.zipCode} onChange={(e) => updateSection('issuer', { zipCode: e.target.value })} />
              <Input label="Telefone" value={form.issuer.phone} onChange={(e) => updateSection('issuer', { phone: e.target.value })} />
              <Input label="E-mail" value={form.issuer.email} onChange={(e) => updateSection('issuer', { email: e.target.value })} />
            </div>
            <Input label="Certificado digital" value={form.issuer.certificate} onChange={(e) => updateSection('issuer', { certificate: e.target.value })} />
          </div>
        )}

        {activeTab === 'tomador' && (
          <div className="invoice-panel">
            <div className="invoice-columns-2">
              <Input
                label="Buscar cliente"
                placeholder="Nome, razao ou CNPJ"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
              />
              <Input
                label="Tomador selecionado"
                value={selectedClient?.name ?? form.recipient.name}
                onChange={(e) => updateSection('recipient', { name: e.target.value })}
              />
            </div>
            <div className="invoice-columns-3">
              <Input label="CPF/CNPJ" value={form.recipient.taxId} onChange={(e) => updateSection('recipient', { taxId: e.target.value })} />
              <Input label="E-mail" value={form.recipient.email} onChange={(e) => updateSection('recipient', { email: e.target.value })} />
              <Input label="Telefone" value={form.recipient.phone} onChange={(e) => updateSection('recipient', { phone: e.target.value })} />
            </div>
            <div className="invoice-columns-2">
              <Input label="Endereco" value={form.recipient.address} onChange={(e) => updateSection('recipient', { address: e.target.value })} />
              <Input label="Numero" value={form.recipient.number} onChange={(e) => updateSection('recipient', { number: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Bairro" value={form.recipient.district} onChange={(e) => updateSection('recipient', { district: e.target.value })} />
              <Input label="Cidade" value={form.recipient.city} onChange={(e) => updateSection('recipient', { city: e.target.value })} />
              <Input label="Estado" value={form.recipient.state} onChange={(e) => updateSection('recipient', { state: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="CEP" value={form.recipient.zipCode} onChange={(e) => updateSection('recipient', { zipCode: e.target.value })} />
              <Input label="Contato" value={form.recipient.contactPerson} onChange={(e) => updateSection('recipient', { contactPerson: e.target.value })} />
              <Input label="E-mail para envio" value={form.recipient.notificationEmail} onChange={(e) => updateSection('recipient', { notificationEmail: e.target.value })} />
            </div>
            <div className="invoice-note">
              O cliente pode ser carregado automaticamente pela OS selecionada ou pela pesquisa abaixo:
            </div>
            <Select
              label="Clientes disponiveis"
              value={form.general.clientId}
              onChange={(e) => updateSection('general', { clientId: e.target.value })}
              options={[
                { value: '', label: 'Selecione um cliente' },
                ...clientOptions.map((client) => ({
                  value: client.id,
                  label: `${client.name} - ${client.taxId}`
                }))
              ]}
            />
          </div>
        )}

        {activeTab === 'servico' && (
          <div className="invoice-panel">
            <div className="invoice-columns-2">
              <Select
                label="Setor relacionado"
                value={form.service.sector}
                onChange={(e) => updateSection('service', { sector: e.target.value })}
                options={sectorOptions}
              />
              <Select
                label="Tipo de servico"
                value={form.service.serviceType}
                onChange={(e) => updateSection('service', { serviceType: e.target.value })}
                options={transportServiceOptions}
              />
            </div>
            <Input label="Descricao detalhada" value={form.service.description} onChange={(e) => updateSection('service', { description: e.target.value })} />
            <div className="invoice-columns-3">
              <Input label="Codigo municipal" value={form.service.municipalCode} onChange={(e) => updateSection('service', { municipalCode: e.target.value })} />
              <Input label="CNAE" value={form.service.cnae} onChange={(e) => updateSection('service', { cnae: e.target.value })} />
              <Input label="CFOP" value={form.service.cfop} onChange={(e) => updateSection('service', { cfop: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="NCM" value={form.service.ncm} onChange={(e) => updateSection('service', { ncm: e.target.value })} />
              <Input label="Unidade" value={form.service.unit} onChange={(e) => updateSection('service', { unit: e.target.value })} />
              <Input label="Quantidade" type="number" step="0.01" min="0" value={form.service.quantity} onChange={(e) => updateSection('service', { quantity: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Valor unitario" type="number" step="0.01" min="0" value={form.service.unitValue} onChange={(e) => updateSection('service', { unitValue: e.target.value })} />
              <Input label="Valor total" value={form.service.totalValue} readOnly />
              <Input label="Local de prestacao - cidade" value={form.service.serviceLocationCity} onChange={(e) => updateSection('service', { serviceLocationCity: e.target.value })} />
            </div>
            <div className="invoice-columns-2">
              <Input label="Local de prestacao - estado" value={form.service.serviceLocationState} onChange={(e) => updateSection('service', { serviceLocationState: e.target.value })} />
              <Input label="Observacoes fiscais" value={form.service.observations} onChange={(e) => updateSection('service', { observations: e.target.value })} />
            </div>
            <div className="invoice-note">
              <strong>Locacao e transporte</strong> aparecem nesta area para apoiar os cenarios da empresa.
            </div>
            <div className="invoice-columns-2">
              <Input label="Tipo de transporte" value={form.service.transportType} onChange={(e) => updateSection('service', { transportType: e.target.value })} />
              <Input label="Origem" value={form.service.transportOrigin} onChange={(e) => updateSection('service', { transportOrigin: e.target.value })} />
            </div>
            <div className="invoice-columns-2">
              <Input label="Destino" value={form.service.transportDestination} onChange={(e) => updateSection('service', { transportDestination: e.target.value })} />
              <Input label="Item locado" value={form.service.rentalItem} onChange={(e) => updateSection('service', { rentalItem: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Inicio da locacao" type="date" value={form.service.rentalStartDate} onChange={(e) => updateSection('service', { rentalStartDate: e.target.value })} />
              <Input label="Devolucao" type="date" value={form.service.rentalEndDate} onChange={(e) => updateSection('service', { rentalEndDate: e.target.value })} />
              <Input label="Valor diario" type="number" step="0.01" min="0" value={form.service.rentalDailyValue} onChange={(e) => updateSection('service', { rentalDailyValue: e.target.value })} />
            </div>
            <Input label="Valor mensal" type="number" step="0.01" min="0" value={form.service.rentalMonthlyValue} onChange={(e) => updateSection('service', { rentalMonthlyValue: e.target.value })} />
          </div>
        )}

        {activeTab === 'itens' && (
          <div className="invoice-panel">
            <div className="invoice-inline-actions">
              <Button variant="secondary" onClick={addItem}>
                Adicionar item
              </Button>
            </div>
            <div className="invoice-list">
              {form.items.map((item, index) => (
                <Card key={item.id} title={`Item ${index + 1}`} subtitle="Descricao, codigo, quantidade e valor unitario.">
                  <div className="invoice-columns-3">
                    <Input label="Descricao" value={item.description} onChange={(e) => updateItem(item.id, { description: e.target.value })} />
                    <Input label="Codigo" value={item.code} onChange={(e) => updateItem(item.id, { code: e.target.value })} />
                    <Input label="Tipo" value={item.type} onChange={(e) => updateItem(item.id, { type: e.target.value })} />
                  </div>
                  <div className="invoice-columns-4">
                    <Input label="Quantidade" type="number" step="0.01" min="0" value={item.quantity} onChange={(e) => updateItem(item.id, { quantity: e.target.value })} />
                    <Input label="Unidade" value={item.unit} onChange={(e) => updateItem(item.id, { unit: e.target.value })} />
                    <Input label="Valor unitario" type="number" step="0.01" min="0" value={item.unitValue} onChange={(e) => updateItem(item.id, { unitValue: e.target.value })} />
                    <Input label="Desconto" type="number" step="0.01" min="0" value={item.discount} onChange={(e) => updateItem(item.id, { discount: e.target.value })} />
                  </div>
                  <div className="invoice-columns-2">
                    <Input label="Acrescimo" type="number" step="0.01" min="0" value={item.addition} onChange={(e) => updateItem(item.id, { addition: e.target.value })} />
                    <Input label="Observacao" value={item.observation} onChange={(e) => updateItem(item.id, { observation: e.target.value })} />
                  </div>
                  <div className="invoice-inline-actions">
                    <Button variant="secondary" size="sm" onClick={() => duplicateItem(item.id)}>
                      Duplicar
                    </Button>
                    <Button variant="danger" size="sm" onClick={() => removeItem(item.id)}>
                      Remover
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            <div className="invoice-note">
              Total estimado calculado automaticamente: <strong>{formatCurrencyBRL(itemTotals.subtotal)}</strong>
            </div>
          </div>
        )}

        {activeTab === 'impostos' && (
          <div className="invoice-panel">
            <div className="invoice-columns-4">
              <Input label="ISS" type="number" step="0.01" min="0" value={form.taxes.iss} onChange={(e) => updateSection('taxes', { iss: e.target.value })} />
              <Input label="ICMS" type="number" step="0.01" min="0" value={form.taxes.icms} onChange={(e) => updateSection('taxes', { icms: e.target.value })} />
              <Input label="PIS" type="number" step="0.01" min="0" value={form.taxes.pis} onChange={(e) => updateSection('taxes', { pis: e.target.value })} />
              <Input label="COFINS" type="number" step="0.01" min="0" value={form.taxes.cofins} onChange={(e) => updateSection('taxes', { cofins: e.target.value })} />
            </div>
            <div className="invoice-columns-4">
              <Input label="IRRF" type="number" step="0.01" min="0" value={form.taxes.irrf} onChange={(e) => updateSection('taxes', { irrf: e.target.value })} />
              <Input label="CSLL" type="number" step="0.01" min="0" value={form.taxes.csll} onChange={(e) => updateSection('taxes', { csll: e.target.value })} />
              <Input label="INSS" type="number" step="0.01" min="0" value={form.taxes.inss} onChange={(e) => updateSection('taxes', { inss: e.target.value })} />
              <Input label="Outras retencoes" type="number" step="0.01" min="0" value={form.taxes.other} onChange={(e) => updateSection('taxes', { other: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Aliquota" type="number" step="0.01" min="0" value={form.taxes.aliquota} onChange={(e) => updateSection('taxes', { aliquota: e.target.value })} />
              <Input label="Base de calculo" value={form.taxes.baseCalculation} readOnly />
              <Input label="Valor do imposto" value={form.taxes.taxValue} readOnly />
            </div>
            <div className="invoice-columns-3">
              <Input label="Valor retido" value={form.taxes.withheldValue} onChange={(e) => updateSection('taxes', { withheldValue: e.target.value })} />
              <Input label="Valor liquido" value={form.taxes.liquidValue} onChange={(e) => updateSection('taxes', { liquidValue: e.target.value })} />
              <Input label="Resumo financeiro" value={formatCurrencyBRL(itemTotals.net)} readOnly />
            </div>
          </div>
        )}

        {activeTab === 'financeiro' && (
          <div className="invoice-panel">
            <div className="invoice-columns-4">
              <Input label="Valor bruto" value={form.finance.grossValue} readOnly />
              <Input label="Desconto" type="number" step="0.01" min="0" value={form.finance.discountValue} onChange={(e) => updateSection('finance', { discountValue: e.target.value })} />
              <Input label="Acrescimo" type="number" step="0.01" min="0" value={form.finance.additionValue} onChange={(e) => updateSection('finance', { additionValue: e.target.value })} />
              <Input label="Impostos" value={form.finance.taxValue} readOnly />
            </div>
            <div className="invoice-columns-4">
              <Input label="Retencoes" type="number" step="0.01" min="0" value={form.finance.retentionsValue} onChange={(e) => updateSection('finance', { retentionsValue: e.target.value })} />
              <Input label="Valor liquido" value={form.finance.netValue} readOnly />
              <Input label="Vencimento" type="date" value={form.finance.dueDate} onChange={(e) => updateSection('finance', { dueDate: e.target.value })} />
              <Select
                label="Forma de pagamento"
                value={form.finance.paymentMethod}
                onChange={(e) => updateSection('finance', { paymentMethod: e.target.value as InvoiceDraftState['finance']['paymentMethod'] })}
                options={paymentMethodOptions}
              />
            </div>
            <div className="invoice-columns-3">
              <Input label="Condicao de pagamento" value={form.finance.paymentCondition} onChange={(e) => updateSection('finance', { paymentCondition: e.target.value })} />
              <Input label="Conta bancaria" value={form.finance.bankAccount} onChange={(e) => updateSection('finance', { bankAccount: e.target.value })} />
              <Select
                label="Status financeiro"
                value={form.finance.status}
                onChange={(e) => updateSection('finance', { status: e.target.value as InvoiceDraftState['finance']['status'] })}
                options={[
                  { value: 'OPEN', label: 'Em aberto' },
                  { value: 'PAID', label: 'Pago' },
                  { value: 'PARTIALLY_PAID', label: 'Parcialmente pago' },
                  { value: 'OVERDUE', label: 'Vencido' },
                  { value: 'CANCELED', label: 'Cancelado' }
                ]}
              />
            </div>
            <Input label="Observacoes financeiras" value={form.finance.notes} onChange={(e) => updateSection('finance', { notes: e.target.value })} />
            <div className="invoice-note">
              O valor final estimado e calculado a partir dos itens, descontos, acrescimos e tributos.
            </div>
          </div>
        )}

        {activeTab === 'anexos' && (
          <div className="invoice-panel">
            <div className="invoice-columns-2">
              <Input
                label="Buscar OS"
                placeholder="Numero da ordem"
                value={serviceOrderSearch}
                onChange={(e) => setServiceOrderSearch(e.target.value)}
              />
              <Input
                label="Buscar contrato"
                placeholder="Codigo ou titulo"
                value={contractSearch}
                onChange={(e) => setContractSearch(e.target.value)}
              />
            </div>
            <div className="invoice-columns-2">
              <Input label="XML fiscal" type="file" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) addAttachment(file, 'XML');
              }} />
              <Input label="PDF fiscal" type="file" onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) addAttachment(file, 'PDF');
              }} />
            </div>
            <div className="invoice-columns-2">
            <Select
              label="Categoria do anexo"
              defaultValue=""
              onChange={() => undefined}
              options={attachmentCategoryOptions}
            />
              <Input
                label="Anexar arquivo qualquer"
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) addAttachment(file, 'OTHER');
                }}
              />
            </div>
            <div className="invoice-list">
              {form.attachments.length > 0 ? (
                form.attachments.map((attachment) => (
                  <div key={attachment.id} className="invoice-list-item">
                    <div>
                      <div className="invoice-list-item__title">{attachment.fileName}</div>
                      <div className="invoice-list-item__meta">
                        {attachment.category} - {attachment.mimeType} - {Math.round(attachment.sizeBytes / 1024)} KB
                      </div>
                    </div>
                    <StatusBadge label={attachment.category} tone="gray" />
                  </div>
                ))
              ) : (
                <div className="invoice-note">Nenhum anexo foi adicionado ainda.</div>
              )}
            </div>
            <div className="invoice-columns-2">
              <div className="invoice-list">
                {serviceOrderOptions.slice(0, 5).map((serviceOrder) => (
                  <div key={serviceOrder.id} className="invoice-list-item">
                    <div>
                      <div className="invoice-list-item__title">OS #{serviceOrder.orderNumber}</div>
                      <div className="invoice-list-item__meta">
                        {serviceOrder.title}
                        {' - '}
                        {serviceOrder.client?.name ?? 'Cliente nao informado'}
                      </div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => updateSection('general', { serviceOrderId: serviceOrder.id })}>
                      Vincular
                    </Button>
                  </div>
                ))}
              </div>
              <div className="invoice-list">
                {contractOptions.slice(0, 5).map((contract) => (
                  <div key={contract.id} className="invoice-list-item">
                    <div>
                      <div className="invoice-list-item__title">{contract.code}</div>
                      <div className="invoice-list-item__meta">{contract.title}</div>
                    </div>
                    <Button variant="secondary" size="sm" onClick={() => updateSection('general', { contractId: contract.id })}>
                      Vincular
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <div className="invoice-warning">
              XML, PDF, comprovantes e contratos ficam prontos para integracao futura. Hoje o editor guarda os metadados localmente.
            </div>
          </div>
        )}

        {activeTab === 'historico' && (
          <div className="invoice-panel">
            <div className="invoice-inline-actions">
              <Button variant="secondary" onClick={() => attachHistory('Consulta manual', 'Usuario revisou o historico da nota.')}>
                Registrar consulta
              </Button>
            </div>
            <div className="invoice-list">
              {form.history.length > 0 ? (
                form.history.map((entry) => (
                  <div key={entry.id} className="invoice-history-item">
                    <div className="invoice-history-item__title">{entry.title}</div>
                    <div className="invoice-history-item__detail">{entry.detail}</div>
                    <div className="invoice-history-item__detail">{formatDateTimeBR(entry.at)}</div>
                  </div>
                ))
              ) : (
                <div className="invoice-note">Nenhum evento registrado ainda.</div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'integracao' && (
          <div className="invoice-panel">
            <div className="invoice-columns-2">
              <Select
                label="Ambiente"
                value={form.integration.environment}
                onChange={(e) => updateSection('integration', { environment: e.target.value as InvoiceDraftState['integration']['environment'] })}
                options={[
                  { value: 'Homologacao', label: 'Homologacao' },
                  { value: 'Producao', label: 'Producao' }
                ]}
              />
              <Input label="Certificado" value={form.integration.certificate} onChange={(e) => updateSection('integration', { certificate: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Token / API key" value={form.integration.tokenOrApiKey} onChange={(e) => updateSection('integration', { tokenOrApiKey: e.target.value })} />
              <Input label="Codigo do municipio" value={form.integration.cityCode} onChange={(e) => updateSection('integration', { cityCode: e.target.value })} />
              <Input label="Inscricao municipal" value={form.integration.municipalRegistration} onChange={(e) => updateSection('integration', { municipalRegistration: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Inscricao estadual" value={form.integration.stateRegistration} onChange={(e) => updateSection('integration', { stateRegistration: e.target.value })} />
              <Input label="Lote" value={form.integration.batchNumber} onChange={(e) => updateSection('integration', { batchNumber: e.target.value })} />
              <Input label="Protocolo" value={form.integration.protocol} onChange={(e) => updateSection('integration', { protocol: e.target.value })} />
            </div>
            <div className="invoice-columns-3">
              <Input label="Codigo de verificacao" value={form.integration.verificationCode} onChange={(e) => updateSection('integration', { verificationCode: e.target.value })} />
              <Input label="Chave de acesso" value={form.integration.accessKey} onChange={(e) => updateSection('integration', { accessKey: e.target.value })} />
              <Input label="XML autorizado" value={form.integration.xmlUrl} onChange={(e) => updateSection('integration', { xmlUrl: e.target.value })} />
            </div>
            <Input label="PDF gerado" value={form.integration.pdfUrl} onChange={(e) => updateSection('integration', { pdfUrl: e.target.value })} />
            <Input label="Mensagem de retorno" value={form.integration.returnMessage} onChange={(e) => updateSection('integration', { returnMessage: e.target.value })} />
            <div className="invoice-note">
              Estrutura preparada para integracao com prefeitura, SEFAZ ou API externa, sem fixar provedor nem certificado.
            </div>
          </div>
        )}
      </Card>

      <Card title="Resumo da nota" subtitle="Preview dos valores e do contexto atual do editor.">
        <div className="invoice-columns-3">
          <div className="invoice-resume-box">
            <div className="invoice-resume-row"><span>Emitente</span><span>{companyProfile.companyName}</span></div>
            <div className="invoice-resume-row"><span>CNPJ</span><span>{companyProfile.taxId}</span></div>
            <div className="invoice-resume-row"><span>Tipo</span><span>{form.general.documentType}</span></div>
          </div>
          <div className="invoice-resume-box">
            <div className="invoice-resume-row"><span>Tomador</span><span>{form.recipient.name || selectedClient?.name || '-'}</span></div>
            <div className="invoice-resume-row"><span>CPF/CNPJ</span><span>{form.recipient.taxId || selectedClient?.taxId || '-'}</span></div>
            <div className="invoice-resume-row"><span>OS</span><span>{selectedServiceOrder ? `#${selectedServiceOrder.orderNumber}` : form.general.serviceOrderId || '-'}</span></div>
          </div>
          <div className="invoice-resume-box">
            <div className="invoice-resume-row"><span>Bruto</span><span>{formatCurrencyBRL(itemTotals.subtotal)}</span></div>
            <div className="invoice-resume-row"><span>Liquido</span><span>{formatCurrencyBRL(itemTotals.net)}</span></div>
            <div className="invoice-resume-row"><span>Emissao</span><span>{formatDateTimeBR(form.general.issueDate ? `${form.general.issueDate}T00:00:00.000Z` : null)}</span></div>
          </div>
        </div>
      </Card>

      <div className="invoice-warning">
        <strong>Importante:</strong> o backend atual emite a nota a partir da OS concluida. Esta tela prepara a experiencia completa de
        cadastro, emissao, anexos e rastreabilidade para a evolucao da integracao fiscal.
      </div>
    </section>
  );
}
