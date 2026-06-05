import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

import {
  PageHeader,
  Breadcrumbs,
  Button,
  Card,
  Input,
  Select,
  DataTable,
  type ColumnDef,
  EmptyState,
  Alert,
  PageLoader,
} from '@/shared/ui';
import { useMeasurements, type Measurement } from '@/features/measurements/api/measurements.api';

export function MeasurementsListPage() {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const measurementsQuery = useMeasurements({ status: statusFilter || undefined });
  const measurements = useMemo(() => measurementsQuery.data?.items ?? [], [measurementsQuery.data?.items]);

  const statusOptions = [
    { value: '', label: 'Todos os status' },
    { value: 'EM_PREPARACAO', label: 'Em Preparação' },
    { value: 'ENVIADA', label: 'Enviada' },
    { value: 'APROVADA', label: 'Aprovada' },
    { value: 'APROVADA_PARCIALMENTE', label: 'Aprovada Parcialmente' },
    { value: 'REJEITADA', label: 'Rejeitada' },
  ];

  const filteredMeasurements = useMemo(
    () =>
      measurements.filter((m) => {
        const matchesSearch = m.mesPreparo.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = !statusFilter || m.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [measurements, searchTerm, statusFilter]
  );

  const columns: ColumnDef<Measurement>[] = [
    {
      key: 'mesPreparo',
      title: 'Período',
      render: (row) => new Date(row.mesPreparo).toLocaleDateString('pt-BR'),
    },
    {
      key: 'items',
      title: 'Items',
      render: (row) => (row.items?.length || 0),
    },
    {
      key: 'valorTotal',
      title: 'Valor Total',
      render: (row) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
          row.valorTotal
        ),
    },
    {
      key: 'valorAprovado',
      title: 'Valor Aprovado',
      render: (row) =>
        row.valorAprovado
          ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
              row.valorAprovado
            )
          : '-',
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => row.status,
    },
  ];

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Medições' }]} />

      <PageHeader title="Medições Mensais" />

      <div style={{ marginBottom: '1rem' }}>
        <Button variant="primary" onClick={() => navigate('/measurements/create')}>
          <Plus size={16} style={{ marginRight: '0.5rem' }} />
          Nova Medição
        </Button>
      </div>

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '1rem' }}>
          <Input
            placeholder="Buscar por período..."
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

      {filteredMeasurements.length === 0 ? (
        <EmptyState title="Nenhuma medição encontrada" description="Comece criando uma nova medição" />
      ) : (
        <Card>
          <DataTable columns={columns} rows={filteredMeasurements} rowKey={(r) => r.id} />
        </Card>
      )}
    </div>
  );
}
