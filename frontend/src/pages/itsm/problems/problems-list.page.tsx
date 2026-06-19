import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { type Priority, type ProblemStatus, useItsmMetrics, useProblems } from '@/features/itsm/api/itsm.api';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Button,
  Card,
  DataTable,
  FilterBar,
  Input,
  MetricCard,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';

import '../../pages.css';
import '../itsm.css';

const statusTone: Record<ProblemStatus, 'red' | 'orange' | 'blue' | 'green' | 'gray'> = {
  OPEN: 'red',
  UNDER_INVESTIGATION: 'orange',
  KNOWN_ERROR: 'blue',
  RESOLVED: 'green',
  CLOSED: 'gray'
};

const priorityTone: Record<Priority, 'green' | 'orange' | 'red'> = {
  LOW: 'green',
  MEDIUM: 'orange',
  HIGH: 'red',
  CRITICAL: 'red'
};

export function ProblemsListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ProblemStatus | ''>('');
  const [priority, setPriority] = useState<Priority | ''>('');
  const [page, setPage] = useState(1);

  const selectedStatus = status === '' ? undefined : status;
  const selectedPriority = priority === '' ? undefined : priority;

  const filter = useMemo(
    () => ({ page, limit: 20, search: search || undefined, status: selectedStatus, priority: selectedPriority }),
    [page, search, selectedStatus, selectedPriority]
  );

  const problemsQuery = useProblems(filter);
  const metricsQuery = useItsmMetrics({ onlyOpen: true });
  const rows = problemsQuery.data?.items ?? [];
  const meta = problemsQuery.data?.meta;

  return (
    <section className="page-grid">
      <div className="itsm-hero itsm-animate-in">
        <div className="itsm-hero-grid">
          <div>
            <p className="itsm-eyebrow">ITSM</p>
            <h1 className="itsm-title">Problem Records</h1>
            <p className="itsm-subtitle">Acompanhe causas raiz, contornos, incidentes e planos de acao em um unico fluxo.</p>
          </div>
          <div className="itsm-toolbar">
            <Button className="itsm-action-btn" onClick={() => void navigate(appRoutes.itsmProblemNew)}>Novo problema</Button>
          </div>
        </div>
      </div>

      <div className="itsm-metrics-grid itsm-animate-in itsm-animate-delay-1">
        <MetricCard label="Problemas" value={metricsQuery.data?.totalProblems ?? 0} />
        <MetricCard label="Mudancas" value={metricsQuery.data?.totalChanges ?? 0} />
        <MetricCard label="Incidentes ligados" value={metricsQuery.data?.linkedIncidents ?? 0} />
        <MetricCard label="Acoes abertas" value={metricsQuery.data?.openActions ?? 0} />
        <MetricCard label="Riscos abertos" value={metricsQuery.data?.openRisks ?? 0} />
        <MetricCard label="Tempo medio" value={`${metricsQuery.data?.meanResolutionHours ?? 0}h`} />
      </div>

      <FilterBar actions={<Button className="itsm-action-btn" variant="secondary" onClick={() => { setSearch(''); setStatus(''); setPriority(''); setPage(1); }}>Limpar</Button>}>
        <Input label="Buscar" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Codigo, titulo ou descricao" />
        <Select
          label="Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as ProblemStatus | '')}
          options={[
            { value: '', label: 'Todos' },
            { value: 'OPEN', label: 'Aberto' },
            { value: 'UNDER_INVESTIGATION', label: 'Em investigacao' },
            { value: 'KNOWN_ERROR', label: 'Known error' },
            { value: 'RESOLVED', label: 'Resolvido' },
            { value: 'CLOSED', label: 'Fechado' }
          ]}
        />
        <Select
          label="Prioridade"
          value={priority}
          onChange={(e) => setPriority(e.target.value as Priority | '')}
          options={[
            { value: '', label: 'Todas' },
            { value: 'LOW', label: 'Baixa' },
            { value: 'MEDIUM', label: 'Media' },
            { value: 'HIGH', label: 'Alta' },
            { value: 'CRITICAL', label: 'Critica' }
          ]}
        />
      </FilterBar>

      {problemsQuery.isError ? (
        <Alert
          variant="danger"
          message={getApiErrorMessage(problemsQuery.error)}
          action={<Button variant="secondary" size="sm" onClick={() => void problemsQuery.refetch()}>Tentar novamente</Button>}
        />
      ) : null}

      <Card className="itsm-panel itsm-animate-in itsm-animate-delay-2" title="Lista de problemas" subtitle="Clique em um item para abrir o detalhe operacional.">
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          loading={problemsQuery.isLoading}
          onRowClick={(row) => void navigate(`${appRoutes.itsmProblems}/${row.id}`)}
          emptyMessage="Nenhum problema encontrado."
          columns={[
            {
              key: 'code',
              title: 'Codigo',
              width: '130px',
              render: (row) => <strong>{row.code}</strong>
            },
            {
              key: 'title',
              title: 'Titulo',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <span style={{ fontWeight: 600 }}>{row.title}</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{row.description.slice(0, 90)}</span>
                </div>
              )
            },
            {
              key: 'status',
              title: 'Status',
              width: '150px',
            render: (row) => <StatusBadge label={row.status.replaceAll('_', ' ')} tone={statusTone[row.status]} className="itsm-status" />
          },
            {
              key: 'priority',
              title: 'Prioridade',
              width: '120px',
            render: (row) => <StatusBadge label={row.priority} tone={priorityTone[row.priority]} className="itsm-status" />
          },
            {
              key: 'owner',
              title: 'Responsavel',
              width: '170px',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.assignedTo?.name ?? '-'}</span>
            },
            {
              key: 'activity',
              title: 'Atividade',
              width: '150px',
              render: (row) => <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{row.commentCount ?? 0} comentarios</span>
            },
            {
              key: 'createdAt',
              title: 'Criado',
              width: '160px',
              render: (row) => <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatDateTime(row.createdAt)}</span>
            }
          ]}
        />
      </Card>

      <Pagination meta={meta} loading={problemsQuery.isLoading} onPageChange={setPage} />
    </section>
  );
}

export default ProblemsListPage;
