import { useState, useMemo } from 'react';
import {
  PageHeader,
  Breadcrumbs,
  Card,
  Input,
  Select,
  DataTable,
  type ColumnDef,
  EmptyState,
  Alert,
  PageLoader,
} from '@/shared/ui';
import { useGlosses, type Gloss } from '@/features/gloss/api/gloss.api';

export function GlossListPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const glossesQuery = useGlosses({ status: statusFilter || undefined });
  const gloss = useMemo(() => glossesQuery.data?.items ?? [], [glossesQuery.data?.items]);

  const statusOptions = [
    { value: '', label: 'Todos os status' },
    { value: 'PENDENTE', label: 'Pendente' },
    { value: 'APROVADA', label: 'Aprovada' },
  ];

  const filteredGloss = useMemo(
    () =>
      gloss.filter((g) => {
        const matchesSearch = g.motivo.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = !statusFilter || g.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [gloss, searchTerm, statusFilter]
  );

  const totalGloss = filteredGloss.reduce(
    (sum, g) => sum + (g.valorCobrado - g.valorAprovado),
    0
  );

  const columns: ColumnDef<Gloss>[] = [
    {
      key: 'dataCriacao',
      title: 'Data',
      render: (row) => new Date(row.dataCriacao).toLocaleDateString('pt-BR'),
    },
    {
      key: 'motivo',
      title: 'Motivo',
      render: (row) => row.motivo,
    },
    {
      key: 'valorCobrado',
      title: 'Valor Cobrado',
      render: (row) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
          row.valorCobrado
        ),
    },
    {
      key: 'valorAprovado',
      title: 'Valor Aprovado',
      render: (row) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
          row.valorAprovado
        ),
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => row.status,
    },
  ];

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Glosas' }]} />

      <PageHeader title="Gestão de Glosas" />

      <Card>
        <p style={{ margin: '0 0 1rem 0' }}>
          <strong>Total em Glosas: </strong>
          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
            totalGloss
          )}
        </p>
      </Card>

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '1rem' }}>
          <Input
            placeholder="Buscar por motivo..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={statusOptions}
          />
        </div>
      </Card>

      {filteredGloss.length === 0 ? (
        <EmptyState
          title="Nenhuma glosa encontrada"
          description="Não há glosas registradas no momento"
        />
      ) : (
        <Card>
          <DataTable columns={columns} rows={filteredGloss} />
        </Card>
      )}
    </div>
  );
}
