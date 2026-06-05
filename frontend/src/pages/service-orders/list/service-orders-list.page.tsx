import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { serviceOrderStatusLabel, serviceOrderStatusTone } from '@/entities/service-order/status-map';
import type { Priority, ServiceOrderStatus } from '@/entities/service-order/types';
import { useClients } from '@/features/clients/api/clients.api';
import { exportServiceOrdersCsv } from '@/features/reports/api/reports.api';
import {
  duplicateServiceOrder,
  useServiceOrderCatalog,
  useServiceOrders
} from '@/features/service-orders/api/service-orders.api';
import { useUsers } from '@/features/users/api/users.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  DataTable,
  FilterBar,
  Input,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import { groupServiceTypesByCategory, resolveSectorFromCategoryName } from '../service-order-taxonomy';
import '../../pages.css';

const priorityLabel: Record<Priority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Critica'
};

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function formatCurrency(value?: string | number | null): string {
  if (value === null || value === undefined || value === '') {
    return '-';
  }
  const parsed = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(parsed)) {
    return '-';
  }
  return currency.format(parsed);
}

export function ServiceOrdersListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [clientId, setClientId] = useState('');
  const [serviceTypeId, setServiceTypeId] = useState('');
  const [assignedTechnicianId, setAssignedTechnicianId] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [page, setPage] = useState(1);

  const catalogQuery = useServiceOrderCatalog();
  const clientsQuery = useClients({ page: 1, limit: 200, active: true });
  const usersQuery = useUsers({ page: 1, limit: 200, status: 'ACTIVE' });

  const filter = useMemo(
    () => ({
      page,
      limit: 20,
      search: search || undefined,
      status: (status || undefined) as ServiceOrderStatus | undefined,
      priority: (priority || undefined) as Priority | undefined,
      clientId: clientId || undefined,
      serviceTypeId: serviceTypeId || undefined,
      assignedTechnicianId: assignedTechnicianId || undefined,
      city: city || undefined,
      state: state || undefined
    }),
    [assignedTechnicianId, city, clientId, page, priority, search, serviceTypeId, state, status]
  );

  const serviceOrdersQuery = useServiceOrders(filter);
  const rows = serviceOrdersQuery.data?.items ?? [];
  const meta = serviceOrdersQuery.data?.meta;
  const summary = serviceOrdersQuery.data?.summary;

  const serviceTypeGroups = useMemo(() => groupServiceTypesByCategory(catalogQuery.data), [catalogQuery.data]);

  function handleClear(): void {
    setSearch('');
    setStatus('');
    setPriority('');
    setClientId('');
    setServiceTypeId('');
    setAssignedTechnicianId('');
    setCity('');
    setState('');
    setPage(1);
  }

  async function handleExport(): Promise<void> {
    try {
      const csv = await exportServiceOrdersCsv({
        search: filter.search,
        status: filter.status,
        priority: filter.priority,
        clientId: filter.clientId,
        serviceTypeId: filter.serviceTypeId,
        assignedTechnicianId: filter.assignedTechnicianId,
        city: filter.city,
        state: filter.state
      });
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ordens-servico-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(url);
      pushToast({ type: 'success', message: 'Exportacao gerada com sucesso.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  async function handleDuplicate(orderId: string): Promise<void> {
    try {
      const duplicated = await duplicateServiceOrder(orderId);
      pushToast({ type: 'success', message: `OS #${duplicated.orderNumber} duplicada com sucesso.` });
      void navigate(`${appRoutes.serviceOrders}/${duplicated.id}`);
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operacoes"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Ordens de Servico' }
            ]}
          />
        }
        title="Ordens de Servico"
        subtitle="Controle operacional de locacoes, transportes e servicos prestados."
        actions={
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <Button variant="secondary" onClick={() => void handleExport()}>
              Exportar
            </Button>
            <Button
              variant="secondary"
              onClick={() => {
                window.print();
              }}
            >
              Imprimir
            </Button>
            <Button variant="secondary" onClick={() => void serviceOrdersQuery.refetch()}>
              Atualizar
            </Button>
            <Link to={appRoutes.serviceOrderNew}>
              <Button>Nova Ordem de Servico</Button>
            </Link>
          </div>
        }
      />

      <div className="metrics-grid">
        <Card title="Total de OS" subtitle="Base filtrada">
          <strong style={{ fontSize: '1.5rem' }}>{summary?.total ?? 0}</strong>
        </Card>
        <Card title="OS abertas" subtitle="Inclui abertas e em analise">
          <strong style={{ fontSize: '1.5rem' }}>{summary?.open ?? 0}</strong>
        </Card>
        <Card title="OS em andamento" subtitle="Operacao ativa">
          <strong style={{ fontSize: '1.5rem' }}>{summary?.inProgress ?? 0}</strong>
        </Card>
        <Card title="OS concluidas" subtitle="Finalizadas">
          <strong style={{ fontSize: '1.5rem' }}>{summary?.completed ?? 0}</strong>
        </Card>
        <Card title="OS canceladas" subtitle="Encerradas sem execucao">
          <strong style={{ fontSize: '1.5rem' }}>{summary?.canceled ?? 0}</strong>
        </Card>
        <Card title="Valor previsto" subtitle="Soma estimada">
          <strong style={{ fontSize: '1.3rem' }}>{formatCurrency(summary?.estimatedValueTotal ?? 0)}</strong>
        </Card>
        <Card title="Valor executado" subtitle="Custos registrados">
          <strong style={{ fontSize: '1.3rem' }}>{formatCurrency(summary?.costValueTotal ?? 0)}</strong>
        </Card>
        <Card title="Transportes em andamento" subtitle="Operacao ativa">
          <strong style={{ fontSize: '1.5rem' }}>{summary?.transportInProgress ?? 0}</strong>
        </Card>
      </div>

      <FilterBar
        actions={
          <>
            <Button variant="secondary" onClick={handleClear}>
              Limpar filtros
            </Button>
            <Button onClick={() => setPage(1)}>Filtrar</Button>
          </>
        }
      >
        <Input
          label="Buscar por numero da OS"
          placeholder="Ex.: 1024"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Select
          label="Buscar por cliente"
          value={clientId}
          onChange={(event) => setClientId(event.target.value)}
          options={[
            { value: '', label: clientsQuery.isLoading ? 'Carregando clientes...' : 'Todos os clientes' },
            ...(clientsQuery.data?.items ?? []).map((client) => ({ value: client.id, label: client.name }))
          ]}
        />
        <Select
          label="Tipo de servico"
          value={serviceTypeId}
          onChange={(event) => setServiceTypeId(event.target.value)}
          options={[
            { value: '', label: catalogQuery.isLoading ? 'Carregando servicos...' : 'Todos os tipos' },
            ...serviceTypeGroups.flatMap((group) =>
              group.serviceTypes.map((serviceType) => ({
                value: serviceType.id,
                label: `${group.name} - ${serviceType.name}`
              }))
            )
          ]}
        />
        <Select
          label="Buscar por responsavel"
          value={assignedTechnicianId}
          onChange={(event) => setAssignedTechnicianId(event.target.value)}
          options={[
            { value: '', label: usersQuery.isLoading ? 'Carregando usuarios...' : 'Todos os responsaveis' },
            ...(usersQuery.data?.items ?? []).map((user) => ({ value: user.id, label: user.fullName }))
          ]}
        />
        <Input label="Cidade" placeholder="Porto Velho" value={city} onChange={(event) => setCity(event.target.value)} />
        <Input label="Estado" placeholder="RO" value={state} onChange={(event) => setState(event.target.value)} />
        <Select
          label="Filtrar por status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={[
            { value: '', label: 'Todos os status' },
            ...Object.entries(serviceOrderStatusLabel).map(([value, label]) => ({ value, label }))
          ]}
        />
        <Select
          label="Filtrar por prioridade"
          value={priority}
          onChange={(event) => setPriority(event.target.value)}
          options={[
            { value: '', label: 'Todas as prioridades' },
            ...Object.entries(priorityLabel).map(([value, label]) => ({ value, label }))
          ]}
        />
      </FilterBar>

      {serviceOrdersQuery.isLoading ? (
        <div className="page-grid">
          <Skeleton height={64} />
          <Skeleton height={300} />
        </div>
      ) : serviceOrdersQuery.isError ? (
        <Alert
          variant="danger"
          title="Nao foi possivel carregar as ordens de servico"
          message={getApiErrorMessage(serviceOrdersQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void serviceOrdersQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          onRowClick={(row) => void navigate(`${appRoutes.serviceOrders}/${row.id}`)}
          caption="Lista operacional de ordens de servico."
          emptyMessage="Nenhuma ordem de servico encontrada para os filtros selecionados."
          columns={[
            {
              key: 'orderNumber',
              title: 'Nº da OS',
              width: '96px',
              render: (row) => <span style={{ fontFamily: 'var(--font-mono)' }}>#{row.orderNumber}</span>
            },
            {
              key: 'openedAt',
              title: 'Data de abertura',
              width: '140px',
              render: (row) => <span style={{ color: 'var(--text-soft)' }}>{formatDateTime(row.openedAt)}</span>
            },
            {
              key: 'client',
              title: 'Cliente',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <strong style={{ fontSize: '0.875rem' }}>{row.client?.name ?? '-'}</strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>{row.client?.taxId ?? '-'}</span>
                </div>
              )
            },
            {
              key: 'sector',
              title: 'Setor',
              width: '170px',
              render: (row) => {
                const sector = resolveSectorFromCategoryName(row.serviceType?.categoryName);
                return <span className="chip-code">{sector === 'RENTAL' ? 'Locação' : sector === 'TRANSPORT' ? 'Transportes' : 'Marítimo'}</span>;
              }
            },
            {
              key: 'serviceType',
              title: 'Tipo de serviço',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <strong style={{ fontSize: '0.875rem' }}>{row.serviceType?.name ?? '-'}</strong>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-soft)' }}>{row.serviceType?.categoryName ?? '-'}</span>
                </div>
              )
            },
            {
              key: 'location',
              title: 'Local/origem-destino',
              render: (row) => (
                <span style={{ color: 'var(--text-soft)', fontSize: '0.84rem' }}>
                  {row.locationAddress ? `${row.locationAddress.city}/${row.locationAddress.state}` : row.customerNotes ?? '-'}
                </span>
              )
            },
            {
              key: 'responsible',
              title: 'Responsável',
              width: '160px',
              render: (row) => (
                <span style={{ fontSize: '0.84rem', color: 'var(--text-soft)' }}>{row.assignedTechnician?.fullName ?? row.assignedTeam?.name ?? '-'}</span>
              )
            },
            {
              key: 'status',
              title: 'Status',
              width: '142px',
              render: (row) => (
                <StatusBadge label={serviceOrderStatusLabel[row.status]} tone={serviceOrderStatusTone[row.status]} />
              )
            },
            {
              key: 'estimatedValue',
              title: 'Valor estimado',
              width: '132px',
              render: (row) => <span style={{ fontWeight: 600 }}>{formatCurrency(row.estimatedValue)}</span>
            },
            {
              key: 'deadline',
              title: 'Prazo',
              width: '132px',
              render: (row) => <span style={{ color: row.slaBreached ? 'var(--danger)' : 'var(--text-soft)' }}>{formatDateTime(row.scheduledEndAt ?? row.slaDueAt)}</span>
            },
            {
              key: 'actions',
              title: 'Ações',
              width: '260px',
              align: 'right',
              render: (row) => (
                <div className="table-actions" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <Link to={`${appRoutes.serviceOrders}/${row.id}`} onClick={(event) => event.stopPropagation()}>
                    <Button size="sm" variant="secondary">Visualizar</Button>
                  </Link>
                  <Link to={`${appRoutes.serviceOrders}/${row.id}/edit`} onClick={(event) => event.stopPropagation()}>
                    <Button size="sm">Editar</Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={(event) => {
                      event.stopPropagation();
                      void handleDuplicate(row.id);
                    }}
                  >
                    Duplicar
                  </Button>
                </div>
              )
            }
          ]}
        />
      )}

      <Pagination meta={meta} loading={serviceOrdersQuery.isLoading} onPageChange={setPage} />
    </section>
  );
}
