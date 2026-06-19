import { useMutation } from '@tanstack/react-query';
import { ClipboardCopy, Download, RefreshCw, ShieldCheck, ShieldX, Users } from 'lucide-react';
import { useMemo, useState } from 'react';

import {
  exportAuditLogsCsv,
  useAuditLogDetail,
  useAuditLogSummary,
  useAuditLogs,
  type AuditLogFilter,
  type AuditLogItem
} from '@/features/audit/api/audit.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  DataTable,
  Drawer,
  FilterBar,
  Input,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';
import { MetricCard } from '@/shared/ui/metric-card/metric-card';
import { useToastStore } from '@/shared/ui/toast';

import '../pages.css';

type AuditFilterState = {
  search: string;
  userName: string;
  actorEmail: string;
  userRole: string;
  module: string;
  action: string;
  actionType: string;
  entityName: string;
  entityId: string;
  severity: string;
  status: string;
  ip: string;
  requestPath: string;
  startDate: string;
  endDate: string;
  sort: string;
};

const defaultFilters: AuditFilterState = {
  search: '',
  userName: '',
  actorEmail: '',
  userRole: '',
  module: '',
  action: '',
  actionType: '',
  entityName: '',
  entityId: '',
  severity: '',
  status: '',
  ip: '',
  requestPath: '',
  startDate: '',
  endDate: '',
  sort: 'createdAt:desc'
};

const severityOptions = [
  { value: '', label: 'Todos' },
  { value: 'INFO', label: 'Informacao' },
  { value: 'WARN', label: 'Alerta' },
  { value: 'ERROR', label: 'Erro' }
];

const statusOptions = [
  { value: '', label: 'Todos' },
  { value: 'SUCCESS', label: 'Sucesso' },
  { value: 'FAILED', label: 'Falha' },
  { value: 'DENIED', label: 'Negado' }
];

const sortOptions = [
  { value: 'createdAt:desc', label: 'Mais recentes' },
  { value: 'createdAt:asc', label: 'Mais antigas' },
  { value: 'action:asc', label: 'Acao A-Z' },
  { value: 'module:asc', label: 'Modulo A-Z' }
];

function getSeverityTone(severity: string): 'gray' | 'blue' | 'orange' | 'red' {
  if (severity === 'INFO') return 'blue';
  if (severity === 'WARN') return 'orange';
  if (severity === 'ERROR') return 'red';
  return 'gray';
}

function getStatusTone(status: string): 'gray' | 'blue' | 'orange' | 'red' | 'green' {
  if (status === 'SUCCESS') return 'green';
  if (status === 'FAILED') return 'orange';
  if (status === 'DENIED') return 'red';
  return 'gray';
}

function toDateBoundaryIso(value: string, endOfDay = false): string | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  const date = new Date(year, month - 1, day, endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
  return date.toISOString();
}

function buildVisibleFilters(filters: AuditFilterState): AuditLogFilter {
  return {
    search: filters.search || undefined,
    userName: filters.userName || undefined,
    actorEmail: filters.actorEmail || undefined,
    userRole: filters.userRole || undefined,
    module: filters.module || undefined,
    action: filters.action || undefined,
    actionType: filters.actionType || undefined,
    entityName: filters.entityName || undefined,
    entityId: filters.entityId || undefined,
    severity: filters.severity || undefined,
    status: filters.status || undefined,
    ip: filters.ip || undefined,
    requestPath: filters.requestPath || undefined,
    startDate: toDateBoundaryIso(filters.startDate),
    endDate: toDateBoundaryIso(filters.endDate, true),
    sort: filters.sort || undefined
  };
}

function formatJson(value: unknown): string {
  if (value === null || value === undefined) return 'Sem dados';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return `${value}`;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return '[valor indisponivel]';
  }
}

function copyToClipboard(value: string): void {
  void navigator.clipboard?.writeText(value);
}

function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export function AuditPage(): React.JSX.Element {
  const pushToast = useToastStore((state) => state.push);
  const [filters, setFilters] = useState<AuditFilterState>(defaultFilters);
  const [page, setPage] = useState(1);
  const [selectedLogId, setSelectedLogId] = useState<string | null>(null);

  const visibleFilters = useMemo(() => buildVisibleFilters(filters), [filters]);
  const tableFilter = useMemo(() => ({ ...visibleFilters, page, limit: 25 }), [page, visibleFilters]);

  const summaryQuery = useAuditLogSummary(visibleFilters);
  const auditQuery = useAuditLogs(tableFilter);
  const detailQuery = useAuditLogDetail(selectedLogId);

  const exportMutation = useMutation({
    mutationFn: () => exportAuditLogsCsv(visibleFilters),
    onSuccess: (csv) => {
      const dateStamp = new Date().toISOString().slice(0, 10);
      downloadTextFile(csv, `audit-logs-${dateStamp}.csv`, 'text/csv;charset=utf-8;');
      pushToast({ type: 'success', message: 'CSV exportado com sucesso.' });
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  function updateFilter<Key extends keyof AuditFilterState>(key: Key, value: AuditFilterState[Key]): void {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  function resetFilters(): void {
    setFilters(defaultFilters);
    setPage(1);
    setSelectedLogId(null);
  }

  function openLog(row: AuditLogItem): void {
    setSelectedLogId(row.id);
  }

  const summary = summaryQuery.data;
  const rows = auditQuery.data?.items ?? [];
  const meta = auditQuery.data?.meta;
  const selectedLog = detailQuery.data ?? null;
  const selectedLogForView = selectedLog ?? rows.find((row) => row.id === selectedLogId) ?? null;

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Governanca"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Auditoria' }
            ]}
          />
        }
        title="Trilha de auditoria"
        subtitle="Historico imutavel de acoes criticas, acessos e mudancas administrativas."
        actions={
          <>
            <Button variant="secondary" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending}>
              <Download size={14} />
              {exportMutation.isPending ? 'Exportando...' : 'Exportar CSV'}
            </Button>
            <Button variant="secondary" onClick={() => void auditQuery.refetch()}>
              <RefreshCw size={14} />
              Atualizar
            </Button>
          </>
        }
      />

      <FilterBar
        actions={
          <Button variant="secondary" onClick={resetFilters}>
            Limpar filtros
          </Button>
        }
      >
        <Input label="Busca" value={filters.search} onChange={(event) => updateFilter('search', event.target.value)} placeholder="Usuário, ação, módulo, IP..." />
        <Input label="Usuário" value={filters.userName} onChange={(event) => updateFilter('userName', event.target.value)} placeholder="Maria Silva" />
        <Input label="E-mail" value={filters.actorEmail} onChange={(event) => updateFilter('actorEmail', event.target.value)} placeholder="admin@oms.local" />
        <Input label="Perfil" value={filters.userRole} onChange={(event) => updateFilter('userRole', event.target.value)} placeholder="SUPER_ADMIN" />
        <Input label="Módulo" value={filters.module} onChange={(event) => updateFilter('module', event.target.value)} placeholder="users, auth..." />
        <Input label="Ação" value={filters.action} onChange={(event) => updateFilter('action', event.target.value)} placeholder="AUTH_LOGIN_FAILED" />
        <Input label="Tipo" value={filters.actionType} onChange={(event) => updateFilter('actionType', event.target.value)} placeholder="AUTH, CREATE..." />
        <Input label="Entidade" value={filters.entityName} onChange={(event) => updateFilter('entityName', event.target.value)} placeholder="User, Contract..." />
        <Input label="ID da entidade" value={filters.entityId} onChange={(event) => updateFilter('entityId', event.target.value)} placeholder="UUID ou código" />
        <Select label="Severidade" value={filters.severity} onChange={(event) => updateFilter('severity', event.target.value)} options={severityOptions} />
        <Select label="Status" value={filters.status} onChange={(event) => updateFilter('status', event.target.value)} options={statusOptions} />
        <Input label="IP" value={filters.ip} onChange={(event) => updateFilter('ip', event.target.value)} placeholder="192.168.0.10" />
        <Input label="Rota/API" value={filters.requestPath} onChange={(event) => updateFilter('requestPath', event.target.value)} placeholder="/api/v1/users/123" />
        <Input label="Início" type="date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} />
        <Input label="Fim" type="date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} />
        <Select label="Ordenação" value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)} options={sortOptions} />
      </FilterBar>

      {summaryQuery.isError ? (
        <Alert
          variant="danger"
          message={getApiErrorMessage(summaryQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void summaryQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : null}

      <div className="metrics-grid">
        <MetricCard label="Total de eventos" value={summary?.total ?? 0} subtitle="Registros do filtro atual" variant="info" icon={ShieldCheck} />
        <MetricCard label="Críticos" value={summary?.criticalEvents ?? 0} subtitle="Eventos com severidade ERROR" variant="danger" icon={ShieldX} />
        <MetricCard label="Segurança" value={summary?.securityEvents ?? 0} subtitle="Login, acesso e proteção" variant="warning" icon={ShieldX} />
        <MetricCard label="Administrativos" value={summary?.administrativeEvents ?? 0} subtitle="Usuários, permissões e configurações" variant="default" icon={Users} />
        <MetricCard label="Falhas de login" value={summary?.loginFailures ?? 0} subtitle="Tentativas inválidas e bloqueios" variant="warning" icon={RefreshCw} />
        <MetricCard label="Acessos negados" value={summary?.accessDenied ?? 0} subtitle="Bloqueios por permissão" variant="danger" icon={ShieldX} />
        <MetricCard label="Alterações de permissões" value={summary?.permissionChanges ?? 0} subtitle="Roles e acessos ajustados" variant="info" icon={Users} />
        <MetricCard label="Exclusões" value={summary?.deletions ?? 0} subtitle="Cancelamentos e remoções" variant="warning" icon={RefreshCw} />
        <MetricCard label="Últimas 24h" value={summary?.last24Hours ?? 0} subtitle="Eventos no período recente" variant="success" icon={RefreshCw} />
      </div>

      <div className="audit-summary-grid">
        <Card title="Módulos mais ativos" subtitle="Distribuição do volume no filtro atual.">
          <div className="audit-summary-list">
            {summary?.topModules?.length ? summary.topModules.map((item) => <span key={item.module} className="chip-code">{item.module} · {item.total}</span>) : <span className="chip-code">Sem dados</span>}
          </div>
        </Card>
        <Card title="Ações mais recorrentes" subtitle="Operações registradas com maior frequência.">
          <div className="audit-summary-list">
            {summary?.topActions?.length ? summary.topActions.map((item) => <span key={item.action} className="chip-code">{item.action} · {item.total}</span>) : <span className="chip-code">Sem dados</span>}
          </div>
        </Card>
      </div>

      <Card title="Eventos recentes" subtitle="Clique em um evento para ver detalhe completo e comparação.">
        {auditQuery.isError ? (
          <Alert
            variant="danger"
            message={getApiErrorMessage(auditQuery.error)}
            action={
              <Button variant="secondary" size="sm" onClick={() => void auditQuery.refetch()}>
                Tentar novamente
              </Button>
            }
          />
        ) : (
          <>
            <DataTable
              rows={rows}
              rowKey={(row) => row.id}
              loading={auditQuery.isLoading}
              emptyMessage="Nenhum registro de auditoria encontrado."
              onRowClick={(row) => openLog(row)}
              rowClassName={(row) => (selectedLogId === row.id ? 'table-row-active' : undefined)}
              columns={[
                {
                  key: 'createdAt',
                  title: 'Data / hora',
                  width: '170px',
                  render: (row) => <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)', fontFamily: 'var(--font-mono)' }}>{formatDateTime(row.createdAt)}</span>
                },
                {
                  key: 'userName',
                  title: 'Usuário',
                  render: (row) => (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontWeight: 600, fontSize: '0.85rem' }}>{row.userName ?? row.actor?.fullName ?? 'System'}</span>
                      <span style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>{row.userEmail ?? row.actor?.email ?? '-'}</span>
                    </div>
                  )
                },
                {
                  key: 'userRole',
                  title: 'Perfil',
                  width: '130px',
                  render: (row) => <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>{row.userRole ?? '-'}</span>
                },
                {
                  key: 'action',
                  title: 'Ação',
                  render: (row) => <code style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', background: 'var(--surface-soft)', padding: '3px 8px', borderRadius: 6, color: 'var(--primary)' }}>{formatJson(row.action)}</code>
                },
                {
                  key: 'module',
                  title: 'Módulo',
                  render: (row) => <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>{formatJson(row.module ?? row.resource)}</span>
                },
                {
                  key: 'entityName',
                  title: 'Entidade',
                  render: (row) => <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>{formatJson(row.entityName ?? row.resource)}</span>
                },
                {
                  key: 'entityId',
                  title: 'ID',
                  width: '120px',
                  render: (row) => <span style={{ fontSize: '0.74rem', fontFamily: 'var(--font-mono)', color: 'var(--text-muted)' }}>{row.entityId ?? row.resourceId ?? '-'}</span>
                },
                {
                  key: 'severity',
                  title: 'Severidade',
                  width: '118px',
                  render: (row) => {
                    const severity = formatJson(row.severity);
                    return <StatusBadge label={severity} tone={getSeverityTone(severity)} />;
                  }
                },
                {
                  key: 'status',
                  title: 'Status',
                  width: '110px',
                  render: (row) => {
                    const status = formatJson(row.status ?? 'SUCCESS');
                    return <StatusBadge label={status} tone={getStatusTone(status)} />;
                  }
                },
                {
                  key: 'ip',
                  title: 'IP',
                  width: '140px',
                  render: (row) => <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>{row.ipAddress ?? row.ip ?? '-'}</span>
                },
                {
                  key: 'actions',
                  title: 'Ações',
                  width: '170px',
                  render: (row) => (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          openLog(row);
                        }}
                      >
                        Ver detalhe
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation();
                          copyToClipboard(row.eventId ?? row.id);
                          pushToast({ type: 'success', message: 'ID do evento copiado.' });
                        }}
                      >
                        <ClipboardCopy size={14} />
                      </Button>
                    </div>
                  )
                }
              ]}
            />

            <Pagination meta={meta} loading={auditQuery.isLoading} onPageChange={setPage} />
          </>
        )}
      </Card>

      <Drawer
        open={Boolean(selectedLogId)}
        title="Detalhe do evento"
        subtitle={selectedLogForView ? `${selectedLogForView.action} · ${selectedLogForView.module ?? selectedLogForView.resource}` : undefined}
        width="lg"
        onClose={() => setSelectedLogId(null)}
      >
        {selectedLogForView ? (
          <div className="detail-grid">
            <Card title="Resumo do evento" subtitle="Dados principais do registro selecionado.">
              <div className="detail-fields">
                <div className="detail-field"><span className="detail-field-label">ID do evento</span><span className="detail-field-value detail-field-value-inline"><code className="chip-code">{selectedLogForView.eventId ?? selectedLogForView.id}</code><Button variant="ghost" size="sm" onClick={() => { copyToClipboard(selectedLogForView.eventId ?? selectedLogForView.id); pushToast({ type: 'success', message: 'ID do evento copiado.' }); }}><ClipboardCopy size={14} /></Button></span></div>
                <div className="detail-field"><span className="detail-field-label">Data / hora</span><span className="detail-field-value">{formatDateTime(selectedLogForView.createdAt)}</span></div>
                <div className="detail-field"><span className="detail-field-label">Usuário</span><span className="detail-field-value">{selectedLogForView.userName ?? selectedLogForView.actor?.fullName ?? 'System'}</span></div>
                <div className="detail-field"><span className="detail-field-label">E-mail</span><span className="detail-field-value">{selectedLogForView.userEmail ?? selectedLogForView.actor?.email ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Perfil</span><span className="detail-field-value">{selectedLogForView.userRole ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Ação</span><span className="detail-field-value">{selectedLogForView.action}</span></div>
                <div className="detail-field"><span className="detail-field-label">Tipo</span><span className="detail-field-value">{selectedLogForView.actionType ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Módulo</span><span className="detail-field-value">{selectedLogForView.module ?? selectedLogForView.resource}</span></div>
                <div className="detail-field"><span className="detail-field-label">Entidade</span><span className="detail-field-value">{selectedLogForView.entityName ?? selectedLogForView.resource}</span></div>
                <div className="detail-field"><span className="detail-field-label">ID da entidade</span><span className="detail-field-value">{selectedLogForView.entityId ?? selectedLogForView.resourceId ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Status</span><span className="detail-field-value"><StatusBadge label={String(selectedLogForView.status ?? 'SUCCESS')} tone={getStatusTone(String(selectedLogForView.status ?? 'SUCCESS'))} /></span></div>
                <div className="detail-field"><span className="detail-field-label">Severidade</span><span className="detail-field-value"><StatusBadge label={String(selectedLogForView.severity)} tone={getSeverityTone(String(selectedLogForView.severity))} /></span></div>
                <div className="detail-field"><span className="detail-field-label">IP</span><span className="detail-field-value">{selectedLogForView.ipAddress ?? selectedLogForView.ip ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">User-agent</span><span className="detail-field-value">{selectedLogForView.userAgent ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Método</span><span className="detail-field-value">{selectedLogForView.requestMethod ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Rota</span><span className="detail-field-value">{selectedLogForView.requestPath ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Motivo</span><span className="detail-field-value">{selectedLogForView.reason ?? '-'}</span></div>
                <div className="detail-field"><span className="detail-field-label">Erro</span><span className="detail-field-value">{selectedLogForView.errorMessage ?? '-'}</span></div>
              </div>
            </Card>

            <Card title="Comparação" subtitle="Antes, depois e campos alterados.">
              <div className="detail-fields">
                <div className="detail-field">
                  <span className="detail-field-label">Campos alterados</span>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.74rem', margin: 0, color: 'var(--text-soft)' }}>{formatJson(selectedLogForView.changedFields)}</pre>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Valor antigo</span>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.74rem', margin: 0, color: 'var(--text-soft)' }}>{formatJson(selectedLogForView.oldValues ?? selectedLogForView.before)}</pre>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Valor novo</span>
                  <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.74rem', margin: 0, color: 'var(--text-soft)' }}>{formatJson(selectedLogForView.newValues ?? selectedLogForView.after)}</pre>
                </div>
              </div>
            </Card>
          </div>
        ) : null}

        {selectedLogForView ? (
          <Card title="Metadados" subtitle="Informações auxiliares de rastreio e contexto.">
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: '0.74rem', color: 'var(--text-soft)', background: 'var(--surface-soft)', border: '1px solid var(--border-subtle)', borderRadius: 12, padding: 14 }}>
              {formatJson(selectedLogForView.metadata)}
            </pre>
          </Card>
        ) : null}
      </Drawer>
    </section>
  );
}
