import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Play, Trash2 } from 'lucide-react';

import { useWebhooks, useDeleteWebhook, useTestWebhook } from '@/features/webhooks/api/webhooks.api';
import { Alert, Button, Card, DataTable, EmptyState, PageHeader, Pagination, StatusBadge, Skeleton, FilterBar, Input, Select } from '@/shared/ui';
import { formatDateTime } from '@/shared/lib/date';
import { appRoutes } from '@/shared/constants/routes';

const eventTypeLabels: Record<string, string> = {
  ALL: 'Todos os eventos',
  'os.created': 'OS Criada',
  'os.status_changed': 'Status OS Alterado',
  'os.scheduled': 'OS Agendada',
  'os.attendance_started': 'Atendimento Iniciado',
  'os.finished': 'OS Finalizada',
  'invoice.issued': 'Fatura Emitida',
  'invoice.canceled': 'Fatura Cancelada',
  'nfse.emitted': 'NFS-e Emitida'
};

export default function WebhooksListPage() {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [eventType, setEventType] = useState('');
  const [activeFilter, setActiveFilter] = useState('');

  const { data, isLoading, isError, refetch } = useWebhooks({ page, limit: 20, eventType: eventType || undefined, isActive: activeFilter === 'active' ? true : activeFilter === 'inactive' ? false : undefined });
  const deleteMutation = useDeleteWebhook();
  const testMutation = useTestWebhook();

  const rows = data?.items ?? data?.data ?? [];
  const total = data?.total ?? data?.meta?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  const columns = [
    {
      header: 'Evento',
      cell: (row: any) => eventTypeLabels[row.eventType] ?? row.eventType
    },
    {
      header: 'URL',
      cell: (row: any) => (
        <code style={{ fontSize: '0.75rem', background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>
          {row.targetUrl.substring(0, 60)}...
        </code>
      )
    },
    {
      header: 'Status',
      cell: (row: any) => (
        <StatusBadge
          label={row.isActive ? 'Ativo' : 'Inativo'}
          tone={row.isActive ? 'success' : 'muted'}
        />
      )
    },
    {
      header: 'Timeout',
      cell: (row: any) => `${row.timeoutSeconds}s`
    },
    {
      header: 'Falhas',
      cell: (row: any) => (
        <span style={{ color: row.failureCount > 0 ? '#dc2626' : '#6b7280' }}>
          {row.failureCount}
        </span>
      )
    },
    {
      header: 'Ultimo Disparo',
      cell: (row: any) => row.lastTriggeredAt ? formatDateTime(new Date(row.lastTriggeredAt)) : '-'
    },
    {
      header: 'Acoes',
      cell: (row: any) => (
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          <Button size="sm" variant="secondary" onClick={() => {
            testMutation.mutate(row.id);
          }} disabled={testMutation.isPending}>
            <Play size={14} />
          </Button>
          <Button size="sm" variant="danger" onClick={() => {
            if (window.confirm('Excluir webhook?')) {
              deleteMutation.mutate(row.id);
            }
          }}>
            <Trash2 size={14} />
          </Button>
        </div>
      )
    }
  ];

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Integracoes"
        title="Webhooks"
        subtitle="Configure disparos de eventos para sistemas externos"
        actions={
          <Button onClick={() => navigate('/webhooks/new')}>
            <Plus className="mr-2" size={16} />
            Novo Webhook
          </Button>
        }
      />

      <Card>
        <FilterBar>
          <Select value={eventType} onChange={(e: any) => { setEventType(e.target.value); setPage(1); }}>
            <option value="">Todos os eventos</option>
            <option value="ALL">Todos (ALL)</option>
            <option value="os.created">OS Criada</option>
            <option value="os.status_changed">Status OS Alterado</option>
            <option value="os.scheduled">OS Agendada</option>
            <option value="os.finished">OS Finalizada</option>
            <option value="invoice.issued">Fatura Emitida</option>
            <option value="nfse.emitted">NFS-e Emitida</option>
          </Select>
          <Select value={activeFilter} onChange={(e: any) => { setActiveFilter(e.target.value); setPage(1); }}>
            <option value="">Todos os status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </Select>
        </FilterBar>
      </Card>

      {isLoading ? (
        <div style={{ display: 'grid', gap: '1rem' }}>
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} height={48} />)}
        </div>
      ) : isError ? (
        <Alert variant="danger" title="Erro ao carregar" message="Nao foi possivel carregar webhooks." action={<Button variant="secondary" onClick={() => refetch()}>Tentar novamente</Button>} />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="Webhook"
          title="Nenhum webhook configurado"
          description="Webhooks permitem que o sistema notifique URLs externas quando eventos ocorrerem."
          action={<Button onClick={() => navigate('/webhooks/new')}>Configurar Webhook</Button>}
        />
      ) : (
        <>
          <DataTable columns={columns} rows={rows} />
          {totalPages > 1 && <Pagination page={page} totalPages={totalPages} onPageChange={setPage} />}
        </>
      )}
    </section>
  );
}
