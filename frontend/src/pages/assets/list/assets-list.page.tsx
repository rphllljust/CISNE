import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Package2, PencilLine, Plus, Trash2 } from 'lucide-react';

import { type Asset, type AssetCondition, type AssetStatus, useAssets, useDeleteAsset } from '@/features/assets/api/assets.api';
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

const statusLabel: Record<AssetStatus, string> = {
  IN_STOCK: 'Em estoque',
  IN_USE: 'Em uso',
  MAINTENANCE: 'Em manutenção',
  RETIRED: 'Fora de uso',
  DISPOSED: 'Baixado'
};
const statusTone: Record<AssetStatus, 'green' | 'gray' | 'orange' | 'red'> = {
  IN_STOCK: 'green',
  IN_USE: 'green',
  MAINTENANCE: 'orange',
  RETIRED: 'gray',
  DISPOSED: 'red'
};
const conditionLabel: Record<AssetCondition, string> = {
  NEW: 'Novo',
  GOOD: 'Bom',
  FAIR: 'Regular',
  POOR: 'Ruim',
  DAMAGED: 'Danificado'
};
const conditionTone: Record<AssetCondition, 'green' | 'blue' | 'orange' | 'red' | 'gray'> = {
  NEW: 'blue',
  GOOD: 'green',
  FAIR: 'orange',
  POOR: 'red',
  DAMAGED: 'red'
};

export function AssetsListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const deleteAsset = useDeleteAsset();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [condition, setCondition] = useState('');
  const [page, setPage] = useState(1);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);

  const filter = useMemo(
    () => ({ page, limit: 20, search: search || undefined, status: status || undefined, condition: condition || undefined }),
    [page, search, status, condition]
  );

  const assetsQuery = useAssets(filter);
  const rows = assetsQuery.data?.items ?? [];
  const meta = assetsQuery.data?.meta;

  const handleDelete = async (): Promise<void> => {
    if (!selectedAsset) {
      return;
    }

    await deleteAsset.mutateAsync(selectedAsset.id);
    setShowDeleteDialog(false);
    setSelectedAsset(null);
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operations"
        breadcrumbs={<Breadcrumbs items={[{ label: 'Painel', to: appRoutes.dashboard }, { label: 'Ativos' }]} />}
        title="Ativos"
        subtitle="Acompanhe o ciclo de vida dos equipamentos, manutencao e inventario."
        actions={
          <Link to={appRoutes.assetNew}>
            <Button>
              <Plus size={16} style={{ marginRight: 8 }} />
              Novo ativo
            </Button>
          </Link>
        }
      />

      <FilterBar
        actions={
          <Button
            variant="secondary"
            onClick={() => {
              setSearch(''); setStatus(''); setCondition(''); setPage(1);
            }}
          >
            Limpar
          </Button>
        }
      >
        <Input label="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Codigo, nome ou numero de serie" />
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          options={[
            { value: '', label: 'Todos statuses' },
            { value: 'IN_STOCK', label: 'Em estoque' },
            { value: 'IN_USE', label: 'Em uso' },
            { value: 'MAINTENANCE', label: 'Em manutencao' },
            { value: 'RETIRED', label: 'Fora de uso' },
            { value: 'DISPOSED', label: 'Baixado' }
          ]}
        />
        <Select
          label="Condition"
          value={condition}
          onChange={(e) => setCondition(e.target.value)}
          options={[
            { value: '', label: 'Todos conditions' },
            { value: 'NEW', label: 'Novo' },
            { value: 'GOOD', label: 'Bom' },
            { value: 'FAIR', label: 'Regular' },
            { value: 'POOR', label: 'Ruim' },
            { value: 'DAMAGED', label: 'Danificado' }
          ]}
        />
      </FilterBar>

      {assetsQuery.isError && (
        <Alert
          variant="danger"
          title="Nao foi possivel carregar os ativos"
          message={getApiErrorMessage(assetsQuery.error)}
          action={<Button variant="secondary" size="sm" onClick={() => void assetsQuery.refetch()}>Tentar novamente</Button>}
        />
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={<Package2 size={18} />}
          title="Nenhum ativo encontrado"
          description="Tente ajustar os filtros ou crie um novo ativo para começar o cadastro."
          action={
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('');
                  setStatus('');
                  setCondition('');
                  setPage(1);
                }}
              >
                Limpar filtros
              </Button>
              <Link to={appRoutes.assetNew}>
                <Button>
                  <Plus size={16} style={{ marginRight: 8 }} />
                  Novo ativo
                </Button>
              </Link>
            </div>
          }
        />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          loading={assetsQuery.isLoading}
          onRowClick={(row) => void navigate(`${appRoutes.assets}/${row.id}`)}
          emptyMessage="Nenhum ativo encontrado."
          columns={[
            {
              key: 'code',
              title: 'Código',
              width: '120px',
              render: (row) => (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>{row.code}</span>
              )
            },
            {
              key: 'name',
              title: 'Ativo',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{row.name}</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{[row.brand, row.model].filter(Boolean).join(' · ')}</span>
                </div>
              )
            },
            {
              key: 'status',
              title: 'Status',
              width: '140px',
              render: (row) => <StatusBadge label={statusLabel[row.status]} tone={statusTone[row.status]} />
            },
            {
              key: 'condition',
              title: 'Condição',
              width: '120px',
              render: (row) => <StatusBadge label={conditionLabel[row.condition]} tone={conditionTone[row.condition]} />
            },
            {
              key: 'location',
              title: 'Localização',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.location ?? '-'}</span>
            },
            {
              key: 'nextPreventiveAt',
              title: 'Próxima manutenção',
              width: '160px',
              render: (row) => (
                <span style={{ fontSize: '0.8rem', color: row.nextPreventiveAt && new Date(row.nextPreventiveAt) < new Date() ? 'var(--danger)' : 'var(--text-soft)' }}>
                  {row.nextPreventiveAt ? formatDateTime(row.nextPreventiveAt) : '-'}
                </span>
              )
            },
            {
              key: 'actions',
              title: '',
              width: '240px',
              align: 'right',
              render: (row) => (
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <Link to={`${appRoutes.assets}/${row.id}`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="secondary">
                      <Eye size={14} style={{ marginRight: 6 }} />
                      Ver
                    </Button>
                  </Link>
                  <Link to={`${appRoutes.assets}/${row.id}/edit`} onClick={(e) => e.stopPropagation()}>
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
                      setSelectedAsset(row);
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

      <Pagination meta={meta} loading={assetsQuery.isLoading} onPageChange={setPage} />

      <Modal
        open={showDeleteDialog}
        title="Excluir ativo"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedAsset(null);
        }}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.6 }}>
            Tem certeza que deseja excluir {selectedAsset?.name ?? 'este ativo'}? A exclusão é lógica e o histórico continua preservado.
          </p>
          {deleteAsset.isError && <Alert variant="danger" message={getApiErrorMessage(deleteAsset.error)} />}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedAsset(null);
              }}
              disabled={deleteAsset.isPending}
            >
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleteAsset.isPending || !selectedAsset}>
              {deleteAsset.isPending ? 'Excluindo...' : 'Excluir ativo'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
