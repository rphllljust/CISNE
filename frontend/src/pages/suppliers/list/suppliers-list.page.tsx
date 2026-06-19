import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownToLine, Eye, Plus, PencilLine, RefreshCw, ScrollText, Trash2 } from 'lucide-react';

import {
  useDeleteSupplier,
  useSupplierSummary,
  useSuppliers,
  type Supplier,
  type SupplierStatus
} from '@/features/suppliers/api/suppliers.api';
import { useUsers } from '@/features/users/api/users.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';
import { MetricCard } from '@/shared/ui/metric-card/metric-card';

import '../../pages.css';

function formatCurrency(value: number | string | null | undefined): string {
  const parsed = typeof value === 'string' ? Number(value) : value ?? 0;
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number.isFinite(parsed) ? parsed : 0);
}

function toCsvText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return `${value}`;
  }
  if (value instanceof Date) return value.toISOString();
  try {
    return JSON.stringify(value) ?? '';
  } catch {
    return '';
  }
}

function downloadCsv(filename: string, rows: Supplier[]): void {
  const escape = (value: unknown) => `"${toCsvText(value).replaceAll('"', '""')}"`;
  const header = ['Fornecedor', 'Nome fantasia', 'CPF/CNPJ', 'Categoria', 'Cidade', 'UF', 'Contato', 'Telefone', 'E-mail', 'Status'];
  const lines = [
    header.map(escape).join(';'),
    ...rows.map((row) =>
      [
        row.name,
        row.legalName ?? '',
        row.taxId,
        row.category ?? '',
        row.city ?? '',
        row.state ?? '',
        row.contactName ?? '',
        row.phone ?? '',
        row.email ?? '',
        row.status
      ]
        .map(escape)
        .join(';')
    )
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function getSupplierStatusTone(active: boolean): 'green' | 'gray' {
  return active ? 'green' : 'gray';
}

const supplierStatusTone: Record<SupplierStatus, 'green' | 'gray' | 'red' | 'blue' | 'orange'> = {
  ACTIVE: 'green',
  INACTIVE: 'gray',
  BLOCKED: 'red',
  UNDER_REVIEW: 'blue',
  PENDING_DOCUMENTS: 'orange',
  CONTRACT_EXPIRED: 'red',
  HOMOLOGATED: 'green',
  NOT_HOMOLOGATED: 'gray'
};

export function SuppliersListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const deleteSupplier = useDeleteSupplier();
  const summaryQuery = useSupplierSummary();
  const usersQuery = useUsers({ page: 1, limit: 100 });

  const [search, setSearch] = useState('');
  const [taxId, setTaxId] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [responsibleInternalId, setResponsibleInternalId] = useState('');
  const [active, setActive] = useState('');
  const [status, setStatus] = useState<SupplierStatus | ''>('');
  const [contractActive, setContractActive] = useState('');
  const [documentPending, setDocumentPending] = useState('');
  const [createdFrom, setCreatedFrom] = useState('');
  const [createdTo, setCreatedTo] = useState('');
  const [page, setPage] = useState(1);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  const filter = useMemo(
    () => ({
      page,
      limit: 20,
      search: search || undefined,
      taxId: taxId || undefined,
      city: city || undefined,
      state: state || undefined,
      responsibleInternalId: responsibleInternalId || undefined,
      active: active === '' ? undefined : active === 'true',
      status: status || undefined,
      contractActive: contractActive === '' ? undefined : contractActive === 'true',
      documentPending: documentPending === '' ? undefined : documentPending === 'true',
      createdFrom: createdFrom || undefined,
      createdTo: createdTo || undefined
    }),
    [page, search, taxId, city, state, responsibleInternalId, active, status, contractActive, documentPending, createdFrom, createdTo]
  );

  const suppliersQuery = useSuppliers(filter);
  const rows = suppliersQuery.data?.items ?? [];
  const meta = suppliersQuery.data?.meta;
  const summary = summaryQuery.data;
  const responsibleOptions = usersQuery.data?.items ?? [];

  const handleDelete = async (): Promise<void> => {
    if (!selectedSupplier) {
      return;
    }

    await deleteSupplier.mutateAsync(selectedSupplier.id);
    setShowDeleteDialog(false);
    setSelectedSupplier(null);
    await suppliersQuery.refetch();
    await summaryQuery.refetch();
  };

  const handleExport = (): void => {
    downloadCsv(`fornecedores-${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const resetFilters = (): void => {
    setSearch('');
    setTaxId('');
    setCity('');
    setState('');
    setResponsibleInternalId('');
    setActive('');
    setStatus('');
    setContractActive('');
    setDocumentPending('');
    setCreatedFrom('');
    setCreatedTo('');
    setPage(1);
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Procurement"
        breadcrumbs={<Breadcrumbs items={[{ label: 'Painel', to: appRoutes.dashboard }, { label: 'Fornecedores' }]} />}
        title="Fornecedores"
        subtitle="Gerencie perfis de fornecedores, contatos e contratos."
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => void summaryQuery.refetch()}>
              <RefreshCw size={16} style={{ marginRight: 8 }} />
              Atualizar
            </Button>
            <Button variant="secondary" onClick={handleExport}>
              <ArrowDownToLine size={16} style={{ marginRight: 8 }} />
              Exportar
            </Button>
            <Link to={appRoutes.contracts}>
              <Button variant="secondary">
                <ScrollText size={16} style={{ marginRight: 8 }} />
                Contratos
              </Button>
            </Link>
            <Link to={appRoutes.reports}>
              <Button variant="secondary">Relatórios</Button>
            </Link>
            <Link to={appRoutes.supplierNew}>
              <Button>
                <Plus size={16} style={{ marginRight: 8 }} />
                Novo fornecedor
              </Button>
            </Link>
          </div>
        }
      />

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '1rem'
        }}
      >
        <MetricCard label="Total de fornecedores" value={summary?.total ?? 0} subtitle={`Filtrados: ${summary?.filteredTotal ?? rows.length}`} />
        <MetricCard label="Ativos" value={summary?.active ?? 0} variant="success" />
        <MetricCard label="Inativos" value={summary?.inactive ?? 0} />
        <MetricCard label="Bloqueados" value={summary?.blocked ?? 0} variant="danger" />
        <MetricCard label="Contrato ativo" value={summary?.activeContractSuppliers ?? 0} variant="info" />
        <MetricCard label="Contrato vencido" value={summary?.contractExpired ?? 0} variant="danger" />
        <MetricCard label="Docs pendentes" value={summary?.pendingDocuments ?? 0} variant="warning" />
        <MetricCard label="Valor total contratado" value={formatCurrency(summary?.totalContractValue ?? 0)} variant="success" />
      </section>

      <FilterBar
        actions={
          <Button variant="secondary" onClick={resetFilters}>
            Limpar filtros
          </Button>
        }
      >
        <Input label="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Razao social, nome fantasia ou CNPJ/CPF" />
        <Input label="CPF/CNPJ" value={taxId} onChange={(e) => setTaxId(e.target.value)} placeholder="Somente numeros ou formatado" />
        <Input label="Cidade" value={city} onChange={(e) => setCity(e.target.value)} placeholder="Cidade do fornecedor" />
        <Input label="UF" value={state} onChange={(e) => setState(e.target.value.toUpperCase())} placeholder="UF" />
        <Select
          label="Status operacional"
          value={active}
          onChange={(e) => setActive(e.target.value)}
          options={[
            { value: '', label: 'Todos' },
            { value: 'true', label: 'Ativos' },
            { value: 'false', label: 'Inativos' }
          ]}
        />
        <Select
          label="Ciclo de vida"
          value={status}
          onChange={(e) => setStatus(e.target.value as SupplierStatus | '')}
          options={[
            { value: '', label: 'Todos' },
            { value: 'ACTIVE', label: 'Ativo' },
            { value: 'INACTIVE', label: 'Inativo' },
            { value: 'BLOCKED', label: 'Bloqueado' },
            { value: 'UNDER_REVIEW', label: 'Em analise' },
            { value: 'PENDING_DOCUMENTS', label: 'Pendente docs' },
            { value: 'CONTRACT_EXPIRED', label: 'Contrato vencido' },
            { value: 'HOMOLOGATED', label: 'Homologado' },
            { value: 'NOT_HOMOLOGATED', label: 'Nao homologado' }
          ]}
        />
        <Select
          label="Contrato ativo"
          value={contractActive}
          onChange={(e) => setContractActive(e.target.value)}
          options={[
            { value: '', label: 'Todos' },
            { value: 'true', label: 'Somente com contrato ativo' },
            { value: 'false', label: 'Sem contrato ativo' }
          ]}
        />
        <Select
          label="Docs pendentes"
          value={documentPending}
          onChange={(e) => setDocumentPending(e.target.value)}
          options={[
            { value: '', label: 'Todos' },
            { value: 'true', label: 'Com pendências' },
            { value: 'false', label: 'Sem pendências' }
          ]}
        />
        <Select
          label="Responsável interno"
          value={responsibleInternalId}
          onChange={(e) => setResponsibleInternalId(e.target.value)}
          options={[{ value: '', label: 'Todos' }, ...responsibleOptions.map((user) => ({ value: user.id, label: user.fullName }))]}
        />
        <Input type="date" label="Cadastro a partir de" value={createdFrom} onChange={(e) => setCreatedFrom(e.target.value)} />
        <Input type="date" label="Cadastro até" value={createdTo} onChange={(e) => setCreatedTo(e.target.value)} />
      </FilterBar>

      {suppliersQuery.isError && (
        <Alert
          variant="danger"
          title="Nao foi possivel carregar os fornecedores"
          message={getApiErrorMessage(suppliersQuery.error)}
          action={<Button variant="secondary" size="sm" onClick={() => void suppliersQuery.refetch()}>Tentar novamente</Button>}
        />
      )}

      {rows.length === 0 ? (
        <EmptyState
          title="Nenhum fornecedor encontrado"
          description="Tente ajustar os filtros ou cadastre um novo fornecedor para iniciar o controle."
          action={
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button variant="secondary" onClick={resetFilters}>
                Limpar filtros
              </Button>
              <Link to={appRoutes.supplierNew}>
                <Button>
                  <Plus size={16} style={{ marginRight: 8 }} />
                  Novo fornecedor
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          loading={suppliersQuery.isLoading}
          onRowClick={(row) => void navigate(`${appRoutes.suppliers}/${row.id}`)}
          emptyMessage="Nenhum fornecedor encontrado."
          columns={[
            {
              key: 'name',
              title: 'Fornecedor',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{row.name}</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{row.legalName ?? row.taxId}</span>
                </div>
              )
            },
            {
              key: 'category',
              title: 'Categoria',
              width: '170px',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.category ?? '-'}</span>
            },
            {
              key: 'city',
              title: 'Cidade/UF',
              width: '140px',
              render: (row) => (
                <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>
                  {row.city && row.state ? `${row.city}/${row.state}` : row.city ?? row.state ?? '-'}
                </span>
              )
            },
            {
              key: 'contact',
              title: 'Contato principal',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <span style={{ fontSize: '0.845rem' }}>{row.contactName ?? '-'}</span>
                  {row.email && <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{row.email}</span>}
                </div>
              )
            },
            {
              key: 'phone',
              title: 'Telefone',
              width: '140px',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.phone ?? '-'}</span>
            },
            {
              key: 'status',
              title: 'Status',
              width: '130px',
              render: (row) => (
                <StatusBadge
                  label={row.status ?? (row.active ? 'Ativo' : 'Inativo')}
                  tone={row.status ? supplierStatusTone[row.status] : getSupplierStatusTone(row.active)}
                />
              )
            },
            {
              key: 'updatedAt',
              title: 'Atualizado',
              width: '150px',
              render: (row) => <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatDateTime(row.updatedAt)}</span>
            },
            {
              key: 'actions',
              title: '',
              width: '220px',
              align: 'right',
              render: (row) => (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Link to={`${appRoutes.suppliers}/${row.id}`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="secondary">
                      <Eye size={14} style={{ marginRight: 6 }} />
                      Ver
                    </Button>
                  </Link>
                  <Link to={`${appRoutes.suppliers}/${row.id}/edit`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="secondary">
                      <PencilLine size={14} style={{ marginRight: 6 }} />
                      Editar
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSupplier(row);
                      setShowDeleteDialog(true);
                    }}
                  >
                    <Trash2 size={14} style={{ marginRight: 6 }} />
                    Excluir
                  </Button>
                </div>
              )
            }
          ]}
        />
      )}

      <Pagination meta={meta} loading={suppliersQuery.isLoading} onPageChange={setPage} />

      <Modal
        open={showDeleteDialog}
        title="Excluir fornecedor"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedSupplier(null);
        }}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.6 }}>
            Tem certeza que deseja excluir {selectedSupplier?.name ?? 'este fornecedor'}? A exclusao e logica e o historico continua preservado.
          </p>
          {deleteSupplier.isError && <Alert variant="danger" message={getApiErrorMessage(deleteSupplier.error)} />}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedSupplier(null);
              }}
              disabled={deleteSupplier.isPending}
            >
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleteSupplier.isPending || !selectedSupplier}>
              {deleteSupplier.isPending ? 'Excluindo...' : 'Excluir fornecedor'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
