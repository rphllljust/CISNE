import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Plus, PencilLine, Trash2 } from 'lucide-react';

import { useDeleteSupplier, useSuppliers, type Supplier, type SupplierStatus } from '@/features/suppliers/api/suppliers.api';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { appRoutes } from '@/shared/constants/routes';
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

import '../../pages.css';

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
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);

  const filter = useMemo(
    () => ({
      page,
      limit: 20,
      search: search || undefined,
      active: active === '' ? undefined : active === 'true',
      status: status === '' ? undefined : (status as SupplierStatus)
    }),
    [page, search, active, status]
  );

  const suppliersQuery = useSuppliers(filter);
  const rows = suppliersQuery.data?.items ?? [];
  const meta = suppliersQuery.data?.meta;

  const handleDelete = async (): Promise<void> => {
    if (!selectedSupplier) {
      return;
    }

    await deleteSupplier.mutateAsync(selectedSupplier.id);
    setShowDeleteDialog(false);
    setSelectedSupplier(null);
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Procurement"
        breadcrumbs={<Breadcrumbs items={[{ label: 'Painel', to: appRoutes.dashboard }, { label: 'Fornecedores' }]} />}
        title="Fornecedores"
        subtitle="Gerencie perfis de fornecedores, contatos e contratos."
        actions={
          <Link to={appRoutes.supplierNew}>
            <Button>
              <Plus size={16} style={{ marginRight: 8 }} />
              Novo fornecedor
            </Button>
          </Link>
        }
      />

      <FilterBar
        actions={
          <Button
            variant="secondary"
              onClick={() => {
                setSearch('');
                setActive('');
                setStatus('');
                setPage(1);
              }}
          >
            Limpar filtros
          </Button>
        }
      >
        <Input label="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Razao social, nome fantasia ou CNPJ/CPF" />
        <Select
          label="Status"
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
          onChange={(e) => setStatus(e.target.value)}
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
              <Button variant="secondary" onClick={() => {
                setSearch('');
                setActive('');
                setStatus('');
                setPage(1);
              }}>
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
              key: 'active',
              title: 'Status',
              width: '110px',
              render: (row) => (
                <StatusBadge
                  label={row.status ?? (row.active ? 'Ativo' : 'Inativo')}
                  tone={row.status ? supplierStatusTone[row.status as SupplierStatus] : getSupplierStatusTone(row.active)}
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
