import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';

import { useNfseList } from '@/features/nfse/api/nfse.api';
import { appRoutes } from '@/shared/constants/routes';
import {
  Alert, Button, Card, DataTable, EmptyState, FilterBar, Input, PageHeader, Pagination, Select, StatusBadge, Skeleton
} from '@/shared/ui';
import { formatDateTime } from '@/shared/lib/date';

const statusConfig: Record<string, { label: string; tone: 'info' | 'success' | 'danger' | 'warning' }> = {
  RASCUNHO: { label: 'Rascunho', tone: 'info' },
  EMITIDA: { label: 'Emitida', tone: 'success' },
  CANCELADA: { label: 'Cancelada', tone: 'danger' },
  REJEITADA_SEFAZ: { label: 'Rejeitada', tone: 'danger' },
  PENDENTE_SEFAZ: { label: 'Pendente SEFAZ', tone: 'warning' }
};

export default function NfseListPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const { data, isLoading, isError } = useNfseList({ page, limit: 20, search, status: statusFilter || undefined });

  const columns = [
    {
      header: 'NFS-e',
      cell: (row: any) => (
        <Link to={`/nfse/${row.id}`} style={{ color: '#3b82f6', textDecoration: 'none', fontWeight: 500 }}>
          #{row.numero ?? '---'}
        </Link>
      )
    },
    {
      header: 'Série',
      cell: (row: any) => row.serie
    },
    {
      header: 'Tomador',
      cell: (row: any) => row.tomadorRazaoSocial ?? row.tomadorCpfCnpj
    },
    {
      header: 'Valor',
      cell: (row: any) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(row.valorServicos)
    },
    {
      header: 'Status',
      cell: (row: any) => {
        const cfg = statusConfig[row.statusNfse] ?? { label: row.statusNfse, tone: 'info' as const };
        return <StatusBadge label={cfg.label} tone={cfg.tone} />;
      }
    },
    {
      header: 'Emissão',
      cell: (row: any) => formatDateTime(new Date(row.dataEmissao))
    },
    {
      header: 'Ações',
      cell: (row: any) => (
        <Link to={`/nfse/${row.id}`}>
          <Button size="sm" variant="secondary">Detalhes</Button>
        </Link>
      )
    }
  ];

  const rows = data?.items ?? data?.data ?? [];
  const total = data?.total ?? data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Fiscal"
        title="Notas Fiscais (NFS-e)"
        subtitle="Consulte e gerencie todas as Notas Fiscais de Servico emitidas"
        actions={
          <Button onClick={() => navigate('/invoices')}>
            <Plus className="mr-2" size={16} />
            Nova a partir de Fatura
          </Button>
        }
      />

      <Card>
        <FilterBar>
          <Input
            placeholder="Buscar por numero, tomador..."
            value={search}
            onChange={(e: any) => { setSearch(e.target.value); setPage(1); }}
            style={{ paddingLeft: '2rem' }}
          />
          <Select value={statusFilter} onChange={(e: any) => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">Todos os status</option>
            <option value="RASCUNHO">Rascunho</option>
            <option value="EMITIDA">Emitida</option>
            <option value="CANCELADA">Cancelada</option>
            <option value="REJEITADA_SEFAZ">Rejeitada</option>
            <option value="PENDENTE_SEFAZ">Pendente SEFAZ</option>
          </Select>
        </FilterBar>
      </Card>

      {isLoading ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} height={48} />)}
        </div>
      ) : isError ? (
        <Alert variant="danger" title="Erro ao carregar NFS-e" message="Nao foi possivel carregar a lista. Tente novamente." />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="FileText"
          title="Nenhuma NFS-e encontrada"
          description="NFS-e serao criadas automaticamente ao faturar ordens de servico concluidas."
          action={
            <Button onClick={() => navigate('/invoices')}>
              Ir para Faturas
            </Button>
          }
        />
      ) : (
        <>
          <DataTable columns={columns} rows={rows} />
          {totalPages > 1 && (
            <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />
          )}
        </>
      )}
    </section>
  );
}
