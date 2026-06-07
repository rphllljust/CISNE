import { FileText } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { useInvoices, type Invoice } from '@/features/invoices/api/invoices.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';

import '../invoices.css';

type InvoiceRow = Invoice & {
  createdById?: string | null;
  issuedById?: string | null;
};

type LocalFilters = {
  clientSearch: string;
  taxIdSearch: string;
  orderSearch: string;
  series: string;
  documentType: string;
  financialStatus: string;
  issuedFrom: string;
  issuedTo: string;
  minAmount: string;
  maxAmount: string;
};

const fiscalStatusLabel: Record<Invoice['status'], string> = {
  DRAFT: 'Rascunho',
  ISSUED: 'Emitida',
  CANCELED: 'Cancelada'
};

const fiscalStatusTone: Record<Invoice['status'], 'gray' | 'green' | 'red'> = {
  DRAFT: 'gray',
  ISSUED: 'green',
  CANCELED: 'red'
};

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function matchesLocalFilters(row: InvoiceRow, filters: LocalFilters): boolean {
  const clientName = row.client?.name ?? '';
  const clientTaxId = row.client?.taxId ?? '';
  const orderNumber = String(row.serviceOrder?.orderNumber ?? '');
  const displayNumber = row.displayNumber ?? String(row.invoiceNumber);
  const grossAmount = Number(row.grossAmount ?? 0);
  const issueDate = row.issueDate ? new Date(row.issueDate) : null;

  if (filters.clientSearch && !clientName.toLowerCase().includes(filters.clientSearch.toLowerCase())) return false;
  if (filters.taxIdSearch && !clientTaxId.replace(/\D/g, '').includes(filters.taxIdSearch.replace(/\D/g, ''))) return false;
  if (filters.orderSearch && !orderNumber.includes(filters.orderSearch.trim())) return false;
  if (filters.series && !(row.series ?? '').toLowerCase().includes(filters.series.toLowerCase())) return false;
  if (filters.documentType && filters.documentType !== 'NFS-e') return false;
  if (filters.financialStatus) {
    const derivedFinancialStatus = row.status === 'CANCELED' ? 'CANCELED' : row.status === 'ISSUED' ? 'OPEN' : 'OPEN';
    if (derivedFinancialStatus !== filters.financialStatus) return false;
  }
  if (filters.issuedFrom && issueDate && issueDate < new Date(`${filters.issuedFrom}T00:00:00`)) return false;
  if (filters.issuedTo && issueDate && issueDate > new Date(`${filters.issuedTo}T23:59:59.999`)) return false;
  if (filters.minAmount && grossAmount < Number(filters.minAmount)) return false;
  if (filters.maxAmount && grossAmount > Number(filters.maxAmount)) return false;

  return Boolean(displayNumber);
}

function exportRowsToCsv(rows: InvoiceRow[]): void {
  const headers = [
    'Nota',
    'Serie',
    'Tipo',
    'Cliente',
    'CPF/CNPJ',
    'OS',
    'Emissao',
    'Valor Bruto',
    'Desconto',
    'Imposto',
    'Valor Liquido',
    'Status Fiscal',
    'Status Financeiro',
    'Responsavel'
  ];

  const lines = rows.map((row) => {
    const financialStatus = row.status === 'CANCELED' ? 'Cancelado' : row.status === 'ISSUED' ? 'Em aberto' : 'Rascunho';
    const values = [
      row.displayNumber ?? String(row.invoiceNumber),
      row.series,
      'NFS-e',
      row.client?.name ?? '-',
      row.client?.taxId ?? '-',
      row.serviceOrder?.orderNumber ? `#${row.serviceOrder.orderNumber}` : '-',
      row.issueDate ? formatDateTime(row.issueDate) : '-',
      row.grossAmount?.toFixed(2) ?? '0.00',
      row.discountAmount?.toFixed(2) ?? '0.00',
      row.taxAmount?.toFixed(2) ?? '0.00',
      row.netAmount?.toFixed(2) ?? '0.00',
      fiscalStatusLabel[row.status],
      financialStatus,
      row.issuedById ?? row.createdById ?? '-'
    ];

    return values.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(',');
  });

  const blob = new Blob([`${headers.map((value) => `"${value}"`).join(',')}\n${lines.join('\n')}`], {
    type: 'text/csv;charset=utf-8'
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `notas-fiscais-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function InvoicesListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const xmlInputRef = useRef<HTMLInputElement | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [filters, setFilters] = useState<LocalFilters>({
    clientSearch: '',
    taxIdSearch: '',
    orderSearch: '',
    series: '',
    documentType: '',
    financialStatus: '',
    issuedFrom: '',
    issuedTo: '',
    minAmount: '',
    maxAmount: ''
  });

  const invoicesQuery = useInvoices({
    page,
    limit: 100,
    search: search || undefined,
    status: status || undefined
  });

  const rows = useMemo(() => (invoicesQuery.data?.items ?? []) as InvoiceRow[], [invoicesQuery.data?.items]);

  const filteredRows = useMemo(
    () => rows.filter((row) => matchesLocalFilters(row, filters)),
    [filters, rows]
  );

  const summary = useMemo(() => {
    const totals = filteredRows.reduce(
      (acc, row) => {
        acc.total += 1;
        acc.gross += Number(row.grossAmount ?? 0);
        acc.discount += Number(row.discountAmount ?? 0);
        acc.tax += Number(row.taxAmount ?? 0);
        acc.net += Number(row.netAmount ?? 0);

        if (row.status === 'DRAFT') acc.draft += 1;
        if (row.status === 'ISSUED') acc.issued += 1;
        if (row.status === 'CANCELED') acc.canceled += 1;
        if (row.status === 'ISSUED') acc.open += 1;

        return acc;
      },
      {
        total: 0,
        draft: 0,
        issued: 0,
        canceled: 0,
        open: 0,
        gross: 0,
        discount: 0,
        tax: 0,
        net: 0
      }
    );

    return totals;
  }, [filteredRows]);

  const financialStatusForRow = (row: InvoiceRow): 'OPEN' | 'PAID' | 'CANCELED' => {
    if (row.status === 'CANCELED') return 'CANCELED';
    if (row.dueDate && new Date(row.dueDate) < new Date() && row.status !== 'ISSUED') return 'OPEN';
    return row.status === 'ISSUED' ? 'OPEN' : 'OPEN';
  };

  const handleXmlImport = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (!file) return;
    setNotice(`XML selecionado: ${file.name}. A importacao fiscal completa pode ser integrada depois.`);
    event.target.value = '';
  };

  return (
    <section className="invoice-page">
      <PageHeader
        eyebrow="Financeiro"
        breadcrumbs={<Breadcrumbs items={[{ label: 'Painel', to: appRoutes.dashboard }, { label: 'Notas Fiscais' }]} />}
        title="Emissao de Notas"
        subtitle="Controle de notas fiscais, faturas e documentos vinculados aos servicos prestados."
        actions={
          <div className="invoice-toolbar__actions">
            <Button variant="secondary" onClick={() => void navigate(appRoutes.invoiceNew)}>
              Nova Nota
            </Button>
            <Button onClick={() => void navigate(appRoutes.invoiceNew)}>
              Emitir Nota
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                xmlInputRef.current?.click();
              }}
            >
              Importar XML
            </Button>
            <Button variant="secondary" onClick={() => exportRowsToCsv(filteredRows)}>
              Exportar
            </Button>
            <Button variant="secondary" onClick={() => void navigate(appRoutes.reports)}>
              Relatorios
            </Button>
            <Button variant="ghost" onClick={() => void invoicesQuery.refetch()}>
              Atualizar
            </Button>
          </div>
        }
      />

      <div className="invoice-summary-grid">
        <div className="invoice-metric">
          <span className="invoice-metric__label">Total de notas</span>
          <strong className="invoice-metric__value">{summary.total}</strong>
          <span className="invoice-metric__hint">Base carregada e filtrada no front end.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Rascunhos</span>
          <strong className="invoice-metric__value">{summary.draft}</strong>
          <span className="invoice-metric__hint">Prontas para revisao.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Emitidas</span>
          <strong className="invoice-metric__value">{summary.issued}</strong>
          <span className="invoice-metric__hint">Documentos autorizados/emitidos.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Canceladas</span>
          <strong className="invoice-metric__value">{summary.canceled}</strong>
          <span className="invoice-metric__hint">Somente com motivo registrado.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Valor total bruto</span>
          <strong className="invoice-metric__value">{formatCurrency(summary.gross)}</strong>
          <span className="invoice-metric__hint">Soma do conjunto visivel.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Descontos</span>
          <strong className="invoice-metric__value">{formatCurrency(summary.discount)}</strong>
          <span className="invoice-metric__hint">Descontos aplicados.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Impostos</span>
          <strong className="invoice-metric__value">{formatCurrency(summary.tax)}</strong>
          <span className="invoice-metric__hint">Tributos informados.</span>
        </div>
        <div className="invoice-metric">
          <span className="invoice-metric__label">Valor liquido</span>
          <strong className="invoice-metric__value">{formatCurrency(summary.net)}</strong>
          <span className="invoice-metric__hint">Valor final das notas filtradas.</span>
        </div>
      </div>

      <Card title="Painel de notas" subtitle="Filtros rapidos, consulta e acao fiscal centralizada.">
        <div className="invoice-stack">
          <FilterBar
            actions={
              <div className="invoice-inline-actions">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStatus('');
                    setFilters({
                      clientSearch: '',
                      taxIdSearch: '',
                      orderSearch: '',
                      series: '',
                      documentType: '',
                      financialStatus: '',
                      issuedFrom: '',
                      issuedTo: '',
                      minAmount: '',
                      maxAmount: ''
                    });
                    setPage(1);
                  }}
                >
                  Limpar filtros
                </Button>
              </div>
            }
          >
            <Input
              label="Buscar por nota, cliente ou OS"
              placeholder="Numero, serie, cliente ou ordem"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
            <Select
              label="Status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: 'Todos os status' },
                { value: 'DRAFT', label: 'Rascunho' },
                { value: 'ISSUED', label: 'Emitida' },
                { value: 'CANCELED', label: 'Cancelada' }
              ]}
            />
            <Input
              label="Cliente"
              placeholder="Filtrar por cliente"
              value={filters.clientSearch}
              onChange={(e) => setFilters((prev) => ({ ...prev, clientSearch: e.target.value }))}
            />
            <Input
              label="CNPJ/CPF"
              placeholder="Somente numeros ou mascara"
              value={filters.taxIdSearch}
              onChange={(e) => setFilters((prev) => ({ ...prev, taxIdSearch: e.target.value }))}
            />
            <Input
              label="OS vinculada"
              placeholder="Numero da ordem"
              value={filters.orderSearch}
              onChange={(e) => setFilters((prev) => ({ ...prev, orderSearch: e.target.value }))}
            />
            <Select
              label="Tipo de documento"
              value={filters.documentType}
              onChange={(e) => setFilters((prev) => ({ ...prev, documentType: e.target.value }))}
              options={[
                { value: '', label: 'Todos os tipos' },
                { value: 'NFS-e', label: 'NFS-e' },
                { value: 'NF-e', label: 'NF-e' },
                { value: 'CT-e', label: 'CT-e' },
                { value: 'MDF-e', label: 'MDF-e' },
                { value: 'Recibo/Fatura', label: 'Recibo/Fatura' }
              ]}
            />
            <Select
              label="Status financeiro"
              value={filters.financialStatus}
              onChange={(e) => setFilters((prev) => ({ ...prev, financialStatus: e.target.value }))}
              options={[
                { value: '', label: 'Todos os status' },
                { value: 'OPEN', label: 'Em aberto' },
                { value: 'PAID', label: 'Pago' },
                { value: 'PARTIALLY_PAID', label: 'Parcialmente pago' },
                { value: 'OVERDUE', label: 'Vencido' },
                { value: 'CANCELED', label: 'Cancelado' }
              ]}
            />
            <Input
              label="Serie"
              placeholder="Ex.: NFS"
              value={filters.series}
              onChange={(e) => setFilters((prev) => ({ ...prev, series: e.target.value }))}
            />
            <Input
              label="Data inicial"
              type="date"
              value={filters.issuedFrom}
              onChange={(e) => setFilters((prev) => ({ ...prev, issuedFrom: e.target.value }))}
            />
            <Input
              label="Data final"
              type="date"
              value={filters.issuedTo}
              onChange={(e) => setFilters((prev) => ({ ...prev, issuedTo: e.target.value }))}
            />
            <Input
              label="Valor minimo"
              type="number"
              min="0"
              step="0.01"
              value={filters.minAmount}
              onChange={(e) => setFilters((prev) => ({ ...prev, minAmount: e.target.value }))}
            />
            <Input
              label="Valor maximo"
              type="number"
              min="0"
              step="0.01"
              value={filters.maxAmount}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxAmount: e.target.value }))}
            />
          </FilterBar>

          {notice ? (
            <Alert variant="info" message={notice} action={<Button variant="secondary" size="sm" onClick={() => setNotice(null)}>Fechar</Button>} />
          ) : null}

          {invoicesQuery.isError ? (
            <Alert
              variant="danger"
              title="Nao foi possivel carregar as notas fiscais"
              message={getApiErrorMessage(invoicesQuery.error)}
              action={<Button variant="secondary" size="sm" onClick={() => void invoicesQuery.refetch()}>Tentar novamente</Button>}
            />
          ) : null}

          {filteredRows.length === 0 && !invoicesQuery.isLoading ? (
            <EmptyState
              icon={<FileText size={18} />}
              title="Nenhuma nota fiscal encontrada"
              description="Ajuste os filtros para visualizar o conjunto de notas disponivel na base atual."
              action={
                <Button onClick={() => void navigate(appRoutes.invoiceNew)}>
                  Criar primeira nota
                </Button>
              }
            />
          ) : (
            <DataTable
              rows={filteredRows}
              rowKey={(row) => row.id}
              loading={invoicesQuery.isLoading}
              onRowClick={(row) => void navigate(`${appRoutes.invoices}/${row.id}`)}
              emptyMessage="Nenhuma nota fiscal encontrada."
              columns={[
                {
                  key: 'displayNumber',
                  title: 'Nº da nota',
                  width: '140px',
                  render: (row) => <strong style={{ fontFamily: 'var(--font-mono)' }}>{row.displayNumber ?? row.invoiceNumber}</strong>
                },
                {
                  key: 'series',
                  title: 'Serie',
                  width: '110px',
                  render: (row) => <span className="invoice-pill">{row.series}</span>
                },
                {
                  key: 'documentType',
                  title: 'Tipo',
                  width: '120px',
                  render: () => <StatusBadge label="NFS-e" tone="gray" />
                },
                {
                  key: 'client',
                  title: 'Cliente',
                  render: (row) => (
                    <div className="invoice-resume-box">
                      <strong>{row.client?.name ?? '-'}</strong>
                      <span className="invoice-muted">{row.client?.taxId ?? '-'}</span>
                    </div>
                  )
                },
                {
                  key: 'serviceOrder',
                  title: 'OS vinculada',
                  width: '140px',
                  render: (row) =>
                    row.serviceOrder ? (
                      <Link to={`${appRoutes.serviceOrders}/${row.serviceOrder.id}`} onClick={(e) => e.stopPropagation()}>
                        #{row.serviceOrder.orderNumber}
                      </Link>
                    ) : (
                      <span className="invoice-muted">-</span>
                    )
                },
                {
                  key: 'issueDate',
                  title: 'Emissao',
                  width: '160px',
                  render: (row) => <span>{row.issueDate ? formatDateTime(row.issueDate) : '-'}</span>
                },
                {
                  key: 'grossAmount',
                  title: 'Valor total',
                  width: '130px',
                  align: 'right',
                  render: (row) => <strong>{formatCurrency(row.netAmount ?? row.grossAmount ?? 0)}</strong>
                },
                {
                  key: 'status',
                  title: 'Status fiscal',
                  width: '150px',
                  render: (row) => <StatusBadge label={fiscalStatusLabel[row.status]} tone={fiscalStatusTone[row.status]} />
                },
                {
                  key: 'financialStatus',
                  title: 'Status financeiro',
                  width: '150px',
                  render: (row) => {
                    const value = financialStatusForRow(row);
                    const labelMap: Record<typeof value, string> = {
                      OPEN: 'Em aberto',
                      PAID: 'Pago',
                      CANCELED: 'Cancelado'
                    };
                    const toneMap: Record<typeof value, 'gray' | 'green' | 'red'> = {
                      OPEN: 'gray',
                      PAID: 'green',
                      CANCELED: 'red'
                    };
                    return <StatusBadge label={labelMap[value]} tone={toneMap[value]} />;
                  }
                },
                {
                  key: 'responsible',
                  title: 'Responsavel',
                  width: '150px',
                  render: (row) => <span className="invoice-muted">{row.issuedById ?? row.createdById ?? 'Sistema'}</span>
                },
                {
                  key: 'actions',
                  title: 'Acoes',
                  width: '230px',
                  align: 'right',
                  render: (row) => (
                    <div className="invoice-table-actions">
                      <Link to={`${appRoutes.invoices}/${row.id}`} onClick={(e) => e.stopPropagation()}>
                        <Button size="sm" variant="secondary">
                          Visualizar
                        </Button>
                      </Link>
                      {row.status === 'ISSUED' ? (
                        <Link to={`${appRoutes.invoices}/${row.id}`} onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="secondary">
                            Detalhes
                          </Button>
                        </Link>
                      ) : null}
                      {row.status !== 'CANCELED' ? (
                        <Link to={`${appRoutes.invoices}/${row.id}`} onClick={(e) => e.stopPropagation()}>
                          <Button size="sm" variant="danger">
                            Cancelar
                          </Button>
                        </Link>
                      ) : null}
                    </div>
                  )
                }
              ]}
            />
          )}

          <Pagination meta={invoicesQuery.data?.meta} loading={invoicesQuery.isLoading} onPageChange={setPage} />
        </div>
      </Card>

      <input ref={xmlInputRef} type="file" accept=".xml,text/xml" hidden onChange={handleXmlImport} />
    </section>
  );
}
