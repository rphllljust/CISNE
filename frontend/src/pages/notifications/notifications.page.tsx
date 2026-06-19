import { useMemo, useState } from 'react';
import {
  Archive,
  Bell,
  CheckCheck,
  CircleAlert,
  CircleCheckBig,
  Clock3,
  Download,
  Eye,
  ExternalLink,
  Filter,
  RefreshCcw,
  ShieldAlert,
  Star,
  TimerReset,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/model';
import {
  archiveNotification,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markNotificationAsUnread,
  type NotificationFilter,
  type NotificationItem,
  type NotificationPriority,
  type NotificationReadState,
  type NotificationSeverity,
  useNotificationDetail,
  useNotificationSummary,
  useNotifications
} from '@/features/notifications/api/notifications.api';
import { httpClient } from '@/shared/api/http-client';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';
import { cn } from '@/shared/lib/cn';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Alert, Breadcrumbs, Button, Card, EmptyState, Input, Pagination, PageHeader, Select, Skeleton, StatusBadge } from '@/shared/ui';
import { Drawer } from '@/shared/ui/drawer';
import { MetricCard } from '@/shared/ui/metric-card/metric-card';
import { useToastStore } from '@/shared/ui/toast';

import '../pages.css';

const categoryOptions = [
  { value: 'OPERATIONAL', label: 'Operacional' },
  { value: 'SLA', label: 'SLA' },
  { value: 'SERVICE', label: 'Servico' },
  { value: 'FINANCIAL', label: 'Financeiro' },
  { value: 'FISCAL', label: 'Fiscal' },
  { value: 'MAINTENANCE', label: 'Manutencao' },
  { value: 'CONTRACT', label: 'Contrato' },
  { value: 'ASSET', label: 'Ativo' },
  { value: 'SUPPLIER', label: 'Fornecedor' },
  { value: 'SERVICE_ORDER', label: 'Ordem de Servico' },
  { value: 'ITSM', label: 'ITSM' },
  { value: 'SECURITY', label: 'Seguranca' },
  { value: 'GOVERNANCE', label: 'Governanca' },
  { value: 'SYSTEM', label: 'Sistema' }
];

const moduleOptions = [
  { value: 'service-orders', label: 'Ordem de Servico' },
  { value: 'invoices', label: 'Nota Fiscal' },
  { value: 'financial', label: 'Financeiro' },
  { value: 'assets', label: 'Ativos' },
  { value: 'suppliers', label: 'Fornecedores' },
  { value: 'settings', label: 'Configuracoes' },
  { value: 'itsm', label: 'ITSM' },
  { value: 'audit', label: 'Auditoria' },
  { value: 'users', label: 'Usuarios' },
  { value: 'system', label: 'Sistema' }
];

const priorityOptions = [
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'CRITICAL', label: 'Critica' }
];

const severityOptions = [
  { value: 'INFO', label: 'Informativa' },
  { value: 'ATTENTION', label: 'Atencao' },
  { value: 'ALERT', label: 'Alerta' },
  { value: 'CRITICAL', label: 'Critica' }
];

const statusOptions = [
  { value: 'UNREAD', label: 'Nao lidas' },
  { value: 'READ', label: 'Lidas' },
  { value: 'ARCHIVED', label: 'Arquivadas' },
  { value: 'ACTION_PENDING', label: 'Acao pendente' },
  { value: 'RESOLVED', label: 'Resolvidas' }
];

const categoryTone: Record<string, 'blue' | 'orange' | 'green' | 'red' | 'gray'> = {
  SLA: 'orange',
  OPERATIONAL: 'blue',
  SERVICE: 'blue',
  FINANCIAL: 'green',
  FISCAL: 'blue',
  MAINTENANCE: 'orange',
  CONTRACT: 'orange',
  ASSET: 'blue',
  SUPPLIER: 'blue',
  SERVICE_ORDER: 'blue',
  ITSM: 'orange',
  SECURITY: 'red',
  GOVERNANCE: 'red',
  SYSTEM: 'gray'
};

const severityTone: Record<NotificationSeverity, 'blue' | 'orange' | 'green' | 'red' | 'gray'> = {
  INFO: 'blue',
  ATTENTION: 'orange',
  ALERT: 'orange',
  CRITICAL: 'red'
};

const priorityTone: Record<NotificationPriority, 'blue' | 'orange' | 'green' | 'red' | 'gray'> = {
  LOW: 'green',
  MEDIUM: 'blue',
  HIGH: 'orange',
  CRITICAL: 'red'
};

const defaultFilters: NotificationFilter = {
  page: 1,
  limit: 20,
  sort: 'createdAt:desc'
};

function stateLabel(state: NotificationReadState): string {
  switch (state) {
    case 'UNREAD':
      return 'Nao lida';
    case 'READ':
      return 'Lida';
    case 'ARCHIVED':
      return 'Arquivada';
    case 'EXPIRED':
      return 'Expirada';
    case 'ACTION_PENDING':
      return 'Acao pendente';
    case 'RESOLVED':
      return 'Resolvida';
    default:
      return state;
  }
}

function resolveRecipientLabel(item: NotificationItem): string {
  if (item.recipientUserId) {
    return `Usuario ${item.recipientUserId.slice(0, 8)}`;
  }

  if (item.recipientRole) {
    return `Perfil ${item.recipientRole}`;
  }

  return 'Sistema';
}

function readValue<T extends string>(value?: string): T | '' {
  return value ? (value as T) : '';
}

function formatDetailValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return `${value}`;
  }

  try {
    return JSON.stringify(value);
  } catch {
    return '[valor indisponivel]';
  }
}

export function NotificationsPage(): React.JSX.Element {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const hasPermission = useAuthStore((state) => state.hasPermission);
  const canManage = hasPermission('notifications:manage');

  const [draftFilters, setDraftFilters] = useState<NotificationFilter>(defaultFilters);
  const [appliedFilters, setAppliedFilters] = useState<NotificationFilter>(defaultFilters);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const notificationsQuery = useNotifications(appliedFilters);
  const summaryQuery = useNotificationSummary(appliedFilters);
  const detailQuery = useNotificationDetail(selectedId ?? undefined);

  const refreshQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['notifications'] }),
      notificationsQuery.refetch(),
      summaryQuery.refetch()
    ]);
  };

  const markReadMutation = useMutation({
    mutationFn: markNotificationAsRead,
    onSuccess: refreshQueries,
    onError: (error) => pushToast({ type: 'error', message: getApiErrorMessage(error) })
  });

  const markUnreadMutation = useMutation({
    mutationFn: markNotificationAsUnread,
    onSuccess: refreshQueries,
    onError: (error) => pushToast({ type: 'error', message: getApiErrorMessage(error) })
  });

  const archiveMutation = useMutation({
    mutationFn: archiveNotification,
    onSuccess: refreshQueries,
    onError: (error) => pushToast({ type: 'error', message: getApiErrorMessage(error) })
  });

  const markAllMutation = useMutation({
    mutationFn: markAllNotificationsAsRead,
    onSuccess: refreshQueries,
    onError: (error) => pushToast({ type: 'error', message: getApiErrorMessage(error) })
  });

  const exportMutation = useMutation({
    mutationFn: async () => {
      const { data } = await httpClient.get('/notifications/export.csv', {
        params: appliedFilters,
        responseType: 'blob'
      });

      const blob = new Blob([data as BlobPart], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'notifications.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    },
    onError: (error) => pushToast({ type: 'error', message: getApiErrorMessage(error) })
  });

  const items = notificationsQuery.data?.items ?? [];
  const meta = notificationsQuery.data?.meta;
  const summary = summaryQuery.data;

  const summaryCards = useMemo(
    () => [
      { label: 'Total', value: summary?.total ?? 0, icon: Bell, variant: 'default' as const },
      { label: 'Nao lidas', value: summary?.unread ?? 0, icon: CircleAlert, variant: 'info' as const },
      { label: 'Criticas', value: summary?.critical ?? 0, icon: ShieldAlert, variant: 'danger' as const },
      { label: 'SLA', value: summary?.slaAlerts ?? 0, icon: Clock3, variant: 'warning' as const },
      { label: 'Operacionais', value: summary?.operational ?? 0, icon: CircleCheckBig, variant: 'default' as const },
      { label: 'Financeiras', value: summary?.financial ?? 0, icon: Star, variant: 'success' as const },
      { label: 'Manutencoes', value: summary?.maintenance ?? 0, icon: TimerReset, variant: 'warning' as const },
      { label: 'Ultimas 24h', value: summary?.last24h ?? 0, icon: RefreshCcw, variant: 'default' as const }
    ],
    [summary]
  );

  const applyFilters = () => {
    setAppliedFilters({
      ...draftFilters,
      page: 1,
      limit: draftFilters.limit ?? 20,
      sort: draftFilters.sort ?? 'createdAt:desc'
    });
  };

  const clearFilters = () => {
    setDraftFilters(defaultFilters);
    setAppliedFilters(defaultFilters);
  };

  const handlePageChange = (page: number) => {
    setAppliedFilters((current) => ({ ...current, page }));
  };

  const openDetail = (id: string) => {
    setSelectedId(id);
  };

  const selectedNotification = detailQuery.data ?? items.find((item) => item.id === selectedId) ?? null;

  const detailMetadata = useMemo(() => {
    if (!selectedNotification) return [];
    const entries = selectedNotification.metadata ? Object.entries(selectedNotification.metadata) : [];
    const payloadEntries = selectedNotification.payload ? Object.entries(selectedNotification.payload) : [];

    return [...entries, ...payloadEntries].filter(([key, value]) => key && value !== undefined);
  }, [selectedNotification]);

  return (
    <section className="page-grid notification-center-page">
      <PageHeader
        eyebrow="Inbox"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Centro de Notificacoes' }
            ]}
          />
        }
        title="Centro de Notificacoes"
        subtitle="Atualizacoes operacionais em tempo real, alertas de SLA e eventos de status dos servicos."
        actions={
          <div className="notification-header-actions">
            <Button variant="secondary" size="sm" onClick={() => void refreshQueries()} disabled={notificationsQuery.isFetching}>
              <RefreshCcw size={14} />
              Atualizar
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => markAllMutation.mutate()}
              disabled={markAllMutation.isPending || (summary?.unread ?? 0) === 0}
            >
              <CheckCheck size={14} />
              Marcar todas como lidas
            </Button>
            {canManage ? (
              <Button variant="secondary" size="sm" onClick={() => navigate(appRoutes.settings)}>
                <Filter size={14} />
                Configuracoes de notificacao
              </Button>
            ) : null}
            {canManage ? (
              <Button variant="primary" size="sm" onClick={() => exportMutation.mutate()} disabled={exportMutation.isPending}>
                <Download size={14} />
                Exportar
              </Button>
            ) : null}
          </div>
        }
      />

      <div className="metrics-grid notification-summary-grid">
        {summaryCards.map((metric) => (
          <MetricCard key={metric.label} label={metric.label} value={metric.value} icon={metric.icon} variant={metric.variant} />
        ))}
      </div>

      <Card>
        <div className="notification-filters">
          <div className="notification-filter-row">
            <Input
              label="Busca geral"
              placeholder="Titulo, mensagem, tipo ou entidade"
              value={draftFilters.search ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, search: event.target.value }))}
            />
            <Input
              label="Tipo"
              placeholder="Ex.: SLA_OVERDUE"
              value={draftFilters.type ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, type: event.target.value }))}
            />
            <Select
              label="Status"
              value={draftFilters.status ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, status: readValue<NotificationReadState>(event.target.value) || undefined }))}
              options={statusOptions}
              placeholder="Todas"
            />
            <Select
              label="Prioridade"
              value={draftFilters.priority ?? ''}
              onChange={(event) =>
                setDraftFilters((current) => ({ ...current, priority: readValue<NotificationPriority>(event.target.value) || undefined }))
              }
              options={priorityOptions}
              placeholder="Todas"
            />
            <Select
              label="Severidade"
              value={draftFilters.severity ?? ''}
              onChange={(event) =>
                setDraftFilters((current) => ({ ...current, severity: readValue<NotificationSeverity>(event.target.value) || undefined }))
              }
              options={severityOptions}
              placeholder="Todas"
            />
            <Select
              label="Categoria"
              value={draftFilters.category ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, category: event.target.value || undefined }))}
              options={categoryOptions}
              placeholder="Todas"
            />
            <Select
              label="Modulo"
              value={draftFilters.module ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, module: event.target.value || undefined }))}
              options={moduleOptions}
              placeholder="Todos"
            />
          </div>

          <div className="notification-filter-row">
            <Input
              label="Usuario destinatario"
              placeholder="UUID ou nome do usuario"
              value={draftFilters.recipientUserId ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, recipientUserId: event.target.value || undefined }))}
            />
            <Input
              label="Perfil destinatario"
              placeholder="Ex.: SUPER_ADMIN"
              value={draftFilters.recipientRole ?? ''}
              onChange={(event) => setDraftFilters((current) => ({ ...current, recipientRole: event.target.value || undefined }))}
            />
            <Input
              label="Data inicial"
              type="datetime-local"
              value={draftFilters.startDate ? draftFilters.startDate.slice(0, 16) : ''}
              onChange={(event) =>
                setDraftFilters((current) => ({
                  ...current,
                  startDate: event.target.value ? new Date(event.target.value).toISOString() : undefined
                }))
              }
            />
            <Input
              label="Data final"
              type="datetime-local"
              value={draftFilters.endDate ? draftFilters.endDate.slice(0, 16) : ''}
              onChange={(event) =>
                setDraftFilters((current) => ({
                  ...current,
                  endDate: event.target.value ? new Date(event.target.value).toISOString() : undefined
                }))
              }
            />
            <Select
              label="Ordenacao"
              value={draftFilters.sort ?? 'createdAt:desc'}
              onChange={(event) => setDraftFilters((current) => ({ ...current, sort: event.target.value }))}
              options={[
                { value: 'createdAt:desc', label: 'Mais recentes' },
                { value: 'createdAt:asc', label: 'Mais antigas' },
                { value: 'priority:desc', label: 'Prioridade' },
                { value: 'severity:desc', label: 'Severidade' }
              ]}
            />
            <div className="notification-filter-switches">
              <label className="notification-toggle">
                <input
                  type="checkbox"
                  checked={Boolean(draftFilters.unreadOnly)}
                  onChange={(event) => setDraftFilters((current) => ({ ...current, unreadOnly: event.target.checked || undefined }))}
                />
                Apenas nao lidas
              </label>
              <label className="notification-toggle">
                <input
                  type="checkbox"
                  checked={Boolean(draftFilters.criticalOnly)}
                  onChange={(event) => setDraftFilters((current) => ({ ...current, criticalOnly: event.target.checked || undefined }))}
                />
                Apenas criticas
              </label>
              <label className="notification-toggle">
                <input
                  type="checkbox"
                  checked={Boolean(draftFilters.actionPendingOnly)}
                  onChange={(event) =>
                    setDraftFilters((current) => ({ ...current, actionPendingOnly: event.target.checked || undefined }))
                  }
                />
                Acao pendente
              </label>
            </div>
          </div>

          <div className="notification-filter-actions">
            <Button variant="secondary" size="sm" onClick={clearFilters}>
              Limpar filtros
            </Button>
            <Button variant="primary" size="sm" onClick={applyFilters}>
              Filtrar
            </Button>
          </div>
        </div>
      </Card>

      {notificationsQuery.isLoading ? (
        <div className="page-grid">
          <Skeleton height={120} />
          <Skeleton height={120} />
          <Skeleton height={120} />
        </div>
      ) : notificationsQuery.isError ? (
        <Alert
          variant="danger"
          title="Notificacoes indisponiveis"
          message={getApiErrorMessage(notificationsQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void notificationsQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Bell size={18} />}
            title="Sem notificacoes"
            description="Atualizacoes operacionais e alertas reais aparecerao aqui."
          />
        </Card>
      ) : (
        <Card>
          <div className="notification-table-wrapper">
            <table className="notification-table">
              <thead>
                <tr>
                  <th>Titulo</th>
                  <th>Modulo</th>
                  <th>Prioridade</th>
                  <th>Severidade</th>
                  <th>Status</th>
                  <th>Destinatario</th>
                  <th>Data</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const isUnread = item.status === 'UNREAD' || item.status === 'ACTION_PENDING';
                  return (
                    <tr key={item.id} className={cn(isUnread && 'notification-row-unread')}>
                      <td>
                        <button className="notification-row-title" onClick={() => openDetail(item.id)}>
                          <span className="notification-row-title-main">{item.title}</span>
                          <span className="notification-row-title-sub">{item.message}</span>
                        </button>
                      </td>
                      <td>
                        <StatusBadge label={item.module ?? item.category ?? 'Sistema'} tone={categoryTone[item.category ?? 'SYSTEM'] ?? 'gray'} />
                      </td>
                      <td>
                        <StatusBadge label={item.priority} tone={priorityTone[item.priority]} />
                      </td>
                      <td>
                        <StatusBadge label={item.severity} tone={severityTone[item.severity]} />
                      </td>
                      <td>
                        <StatusBadge label={stateLabel(item.status)} tone={isUnread ? 'red' : 'gray'} />
                      </td>
                      <td>{resolveRecipientLabel(item)}</td>
                      <td>{formatDateTime(item.createdAt)}</td>
                      <td>
                        <div className="notification-table-actions">
                          <Button variant="secondary" size="sm" onClick={() => openDetail(item.id)}>
                            <Eye size={14} />
                            Detalhe
                          </Button>
                          {isUnread ? (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => markReadMutation.mutate(item.id)}
                              disabled={markReadMutation.isPending}
                            >
                              <CircleCheckBig size={14} />
                              Lida
                            </Button>
                          ) : (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => markUnreadMutation.mutate(item.id)}
                              disabled={markUnreadMutation.isPending}
                            >
                              <CircleAlert size={14} />
                              Nao lida
                            </Button>
                          )}
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => archiveMutation.mutate(item.id)}
                            disabled={archiveMutation.isPending}
                          >
                            <Archive size={14} />
                            Arquivar
                          </Button>
                          {item.actionUrl ? (
                            <a className="notification-table-link" href={item.actionUrl}>
                              <ExternalLink size={14} />
                              Abrir
                            </a>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <Pagination meta={meta} loading={notificationsQuery.isFetching} onPageChange={handlePageChange} />
        </Card>
      )}

      <Drawer
        open={Boolean(selectedNotification)}
        title={selectedNotification?.title ?? 'Notificacao'}
        subtitle={selectedNotification ? `${selectedNotification.module ?? 'Sistema'} • ${stateLabel(selectedNotification.status)}` : undefined}
        onClose={() => setSelectedId(null)}
        width="lg"
        footer={
          selectedNotification ? (
            <div className="notification-detail-footer">
              {selectedNotification.actionUrl ? (
                <a className="notification-detail-link" href={selectedNotification.actionUrl}>
                  <ExternalLink size={14} />
                  Abrir registro relacionado
                </a>
              ) : null}
              <Button variant="secondary" size="sm" onClick={() => setSelectedId(null)}>
                Fechar
              </Button>
            </div>
          ) : null
        }
      >
        {detailQuery.isLoading ? (
          <div className="page-grid">
            <Skeleton height={80} />
            <Skeleton height={80} />
            <Skeleton height={80} />
          </div>
        ) : detailQuery.isError ? (
          <Alert
            variant="danger"
            title="Detalhe indisponivel"
            message={getApiErrorMessage(detailQuery.error)}
            action={
              <Button variant="secondary" size="sm" onClick={() => void detailQuery.refetch()}>
                Tentar novamente
              </Button>
            }
          />
        ) : selectedNotification ? (
          <div className="notification-detail">
            <div className="notification-detail-head">
              <StatusBadge label={selectedNotification.module ?? selectedNotification.category ?? 'Sistema'} tone={categoryTone[selectedNotification.category ?? 'SYSTEM'] ?? 'gray'} />
              <StatusBadge label={selectedNotification.priority} tone={priorityTone[selectedNotification.priority]} />
              <StatusBadge label={selectedNotification.severity} tone={severityTone[selectedNotification.severity]} />
              <StatusBadge label={stateLabel(selectedNotification.status)} tone={selectedNotification.status === 'READ' ? 'gray' : 'red'} />
            </div>

            <div className="notification-detail-message">
              <p>{selectedNotification.message}</p>
            </div>

            <div className="notification-detail-grid">
              <div className="notification-detail-field">
                <span>Tipo</span>
                <strong>{selectedNotification.type}</strong>
              </div>
              <div className="notification-detail-field">
                <span>Modulo</span>
                <strong>{selectedNotification.module ?? 'Sistema'}</strong>
              </div>
              <div className="notification-detail-field">
                <span>Destinatario</span>
                <strong>{resolveRecipientLabel(selectedNotification)}</strong>
              </div>
              <div className="notification-detail-field">
                <span>Referencia</span>
                <strong>{selectedNotification.relatedEntity ?? 'N/A'}</strong>
              </div>
              <div className="notification-detail-field">
                <span>ID relacionado</span>
                <strong>{selectedNotification.relatedEntityId ?? 'N/A'}</strong>
              </div>
              <div className="notification-detail-field">
                <span>Criada em</span>
                <strong>{formatDateTime(selectedNotification.createdAt)}</strong>
              </div>
              <div className="notification-detail-field">
                <span>Lida em</span>
                <strong>{selectedNotification.readAt ? formatDateTime(selectedNotification.readAt) : 'Nao lida'}</strong>
              </div>
              <div className="notification-detail-field">
                <span>Arquivada em</span>
                <strong>{selectedNotification.archivedAt ? formatDateTime(selectedNotification.archivedAt) : 'Nao arquivada'}</strong>
              </div>
            </div>

            <div className="notification-detail-metadata">
              <h4>Metadados</h4>
              {detailMetadata.length === 0 ? (
                <p className="notification-detail-empty">Sem metadados adicionais.</p>
              ) : (
                <div className="notification-detail-kv">
                  {detailMetadata.map(([key, value]) => (
                    <div key={key} className="notification-detail-kv-item">
                      <span>{key}</span>
                      <strong>{formatDetailValue(value)}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="notification-detail-actions">
              {selectedNotification.status === 'UNREAD' || selectedNotification.status === 'ACTION_PENDING' ? (
                <Button variant="secondary" size="sm" onClick={() => markReadMutation.mutate(selectedNotification.id)}>
                  Marcar como lida
                </Button>
              ) : (
                <Button variant="secondary" size="sm" onClick={() => markUnreadMutation.mutate(selectedNotification.id)}>
                  Marcar como nao lida
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={() => archiveMutation.mutate(selectedNotification.id)}>
                Arquivar
              </Button>
              {selectedNotification.actionUrl ? (
                <a className="notification-detail-link" href={selectedNotification.actionUrl}>
                  <ExternalLink size={14} />
                  Abrir registro relacionado
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </Drawer>
    </section>
  );
}
