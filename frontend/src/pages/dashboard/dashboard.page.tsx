import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { useMemo, useState } from 'react';
import { ArrowUpRight, CircleDollarSign, Gauge, Landmark, Layers3, ShieldAlert, Truck, TrendingDown, TrendingUp } from 'lucide-react';

import type { ServiceOrderStatus } from '@/entities/service-order/types';
import { serviceOrderStatusLabel, serviceOrderStatusTone } from '@/entities/service-order/status-map';
import type { DashboardOverview, ExecutiveDashboard } from '@/entities/dashboard/types';
import { useDashboardOverview, useExecutiveDashboard } from '@/features/dashboard/api/dashboard.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Alert, Breadcrumbs, Button, Card, DataTable, FilterBar, Input, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { MetricCard } from '@/shared/ui/metric-card/metric-card';

import '@/widgets/charts/charts.css';
import '../pages.css';
import './dashboard.page.css';

type LabelTone = 'blue' | 'orange' | 'green' | 'red' | 'gray' | 'info' | 'success' | 'warning' | 'danger' | 'muted';

const VEHICLE_STATUS_LABELS: Record<string, string> = {
  DISPONIVEL: 'Disponivel',
  EM_SERVICO: 'Em servico',
  EM_MANUTENCAO: 'Em manutencao',
  BLOQUEADO: 'Bloqueado',
  AGUARDANDO_DOCUMENTO: 'Aguardando documento'
};

const VEHICLE_STATUS_TONES: Record<string, LabelTone> = {
  DISPONIVEL: 'success',
  EM_SERVICO: 'info',
  EM_MANUTENCAO: 'warning',
  BLOQUEADO: 'danger',
  AGUARDANDO_DOCUMENTO: 'orange'
};

const CONTRACT_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Rascunho',
  ACTIVE: 'Ativo',
  SUSPENDED: 'Suspenso',
  EXPIRED: 'Expirado',
  CANCELED: 'Cancelado'
};

const CONTRACT_STATUS_TONES: Record<string, LabelTone> = {
  DRAFT: 'gray',
  ACTIVE: 'success',
  SUSPENDED: 'warning',
  EXPIRED: 'danger',
  CANCELED: 'muted'
};

const NFSE_STATUS_LABELS: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  EMITIDA: 'Emitida',
  CANCELADA: 'Cancelada',
  REJEITADA_SEFAZ: 'Rejeitada',
  PENDENTE_SEFAZ: 'Pendente'
};

const NFSE_STATUS_TONES: Record<string, LabelTone> = {
  RASCUNHO: 'gray',
  EMITIDA: 'success',
  CANCELADA: 'danger',
  REJEITADA_SEFAZ: 'warning',
  PENDENTE_SEFAZ: 'orange'
};

const INVOICE_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Rascunho',
  ISSUED: 'Emitida',
  CANCELED: 'Cancelada'
};

const INVOICE_STATUS_TONES: Record<string, LabelTone> = {
  DRAFT: 'gray',
  ISSUED: 'success',
  CANCELED: 'danger'
};

const PRIORITY_LABELS: Record<string, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Critica'
};

const PRIORITY_TONES: Record<string, LabelTone> = {
  LOW: 'green',
  MEDIUM: 'info',
  HIGH: 'warning',
  CRITICAL: 'danger'
};

const CHART_COLORS = ['#0f62fe', '#06b6d4', '#16a34a', '#d97706', '#7c3aed', '#dc2626'];

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0
  });
}

function formatCurrencyCompact(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    notation: 'compact',
    maximumFractionDigits: 1
  });
}

function formatPercent(value: number): string {
  return `${value.toFixed(1)}%`;
}

function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-';
  return new Intl.DateTimeFormat('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  }).format(new Date(value));
}

function formatDate(value: string | null | undefined): string {
  if (!value) return '-';
  return new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' }).format(new Date(value));
}

function formatStatusLabel(status: string): string {
  return serviceOrderStatusLabel[status as ServiceOrderStatus] ?? status;
}

function formatStatusTone(status: string): LabelTone {
  return (serviceOrderStatusTone[status as ServiceOrderStatus] as LabelTone) ?? 'gray';
}

function formatRelativeHours(value: string | null | undefined): string {
  if (!value) return '-';
  const diff = new Date(value).getTime() - Date.now();
  const hours = Math.round(Math.abs(diff) / (1000 * 60 * 60));
  if (hours < 24) {
    return diff >= 0 ? `em ${hours}h` : `${hours}h atras`;
  }
  const days = Math.round(hours / 24);
  return diff >= 0 ? `em ${days}d` : `${days}d atras`;
}

function toBadgeTone(value: string, map: Record<string, LabelTone>): LabelTone {
  return map[value] ?? 'gray';
}

function getStatusShareColor(index: number): string {
  const color = CHART_COLORS[index % CHART_COLORS.length];
  const fallbackColor = CHART_COLORS[0] ?? '#0f62fe';
  return color ?? fallbackColor;
}

function buildFallbackExecutiveDashboard(overview: DashboardOverview | undefined): ExecutiveDashboard | undefined {
  if (!overview) return undefined;

  const serviceOrdersTotal =
    overview.cards.totalOpen + overview.cards.totalInProgress + overview.cards.totalCompleted + overview.cards.totalCanceled;

  return {
    period: {
      startDate: '',
      endDate: '',
      label: 'Visao operacional atual'
    },
    summary: {
      revenue: 0,
      costs: 0,
      profit: 0,
      marginPercent: 0,
      serviceOrders: {
        total: serviceOrdersTotal,
        open: overview.cards.totalOpen,
        inProgress: overview.cards.totalInProgress,
        completed: overview.cards.totalCompleted,
        canceled: overview.cards.totalCanceled,
        overdue: overview.cards.totalOverdue,
        unassigned: 0
      },
      billing: {
        invoiceCount: 0,
        invoicesCanceled: 0,
        activeContracts: 0,
        expiringContracts30d: 0,
        totalNfse: 0,
        pendingNfse: 0
      },
      fleet: {
        total: 0,
        available: 0,
        inService: 0,
        maintenance: 0,
        blocked: 0,
        awaitingDocuments: 0
      },
      contracts: {
        draft: 0,
        active: 0,
        suspended: 0,
        expired: 0,
        canceled: 0
      }
    },
    charts: {
      financialEvolution: [],
      serviceOrdersByStatus: overview.charts.byStatus,
      vehicleStatus: [],
      contractStatus: [],
      nfseStatus: [],
      costsByType: {},
      topClients: overview.charts.byClient.map((item) => ({
        clientId: item.clientId,
        clientName: item.clientName,
        revenue: item.total,
        invoices: item.total
      })),
      topTechnicians: overview.charts.byTechnician.map((item) => ({
        technicianId: item.technicianId,
        technicianName: item.technicianName,
        total: item.total
      }))
    },
    recent: {
      serviceOrders: [],
      invoices: [],
      alerts: []
    }
  };
}

export function DashboardPage(): React.JSX.Element {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const filter = useMemo(
    () => ({
      startDate: startDate || undefined,
      endDate: endDate || undefined
    }),
    [startDate, endDate]
  );

  const executiveQuery = useExecutiveDashboard(filter);
  const overviewQuery = useDashboardOverview(filter);
  const data = executiveQuery.data ?? buildFallbackExecutiveDashboard(overviewQuery.data);
  const hasExecutiveData = Boolean(executiveQuery.data);

  const serviceOrderRows = data?.recent.serviceOrders ?? [];
  const invoiceRows = data?.recent.invoices ?? [];
  const alerts = data?.recent.alerts ?? [];
  const costRows = Object.entries(data?.charts.costsByType ?? {})
    .map(([type, total]) => ({ type, total }))
    .sort((a, b) => b.total - a.total);

  const topClientRows = data?.charts.topClients ?? [];
  const serviceOrderStatusTotals = data?.charts.serviceOrdersByStatus ?? [];
  const vehicleStatusTotals = data?.charts.vehicleStatus ?? [];
  const contractStatusTotals = data?.charts.contractStatus ?? [];
  const nfseStatusTotals = data?.charts.nfseStatus ?? [];
  const vehicleChartData = vehicleStatusTotals.map((item) => ({
    ...item,
    label: VEHICLE_STATUS_LABELS[item.status] ?? item.status
  }));
  const heroSignals = data
    ? [
        { label: 'Margem', value: formatPercent(data.summary.marginPercent) },
        { label: 'SLA atrasado', value: `${data.summary.serviceOrders.overdue}` },
        { label: 'Frota disponivel', value: `${data.summary.fleet.available}` },
        { label: 'Contratos a vencer', value: `${data.summary.billing.expiringContracts30d}` }
      ]
    : [];

  return (
    <section className="dashboard-page">
      <PageHeader
        eyebrow="Diretoria"
        breadcrumbs={<Breadcrumbs items={[{ label: 'Painel', to: appRoutes.dashboard }]} />}
        title="Painel executivo"
        subtitle={
          data
            ? `Visao consolidada de operacao, faturamento, frota e contratos. Periodo: ${data.period.label}.`
            : 'Visao consolidada de operacao, faturamento, frota e contratos.'
        }
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Input
              type="date"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
            <Input
              type="date"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
            <Button
              variant="secondary"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
            >
              Limpar
            </Button>
            {executiveQuery.isError ? (
              <Button size="sm" onClick={() => void executiveQuery.refetch()}>
                Tentar novamente
              </Button>
            ) : null}
          </div>
        }
      />

      <Card className="dashboard-hero">
        <div className="dashboard-hero-grid">
          <div className="dashboard-hero-copy">
            <span className="dashboard-hero-kicker">Centro de comando</span>
            <h2>Painel executivo com leitura direta do negocio</h2>
            <p>
              Consolidado de receita, custos, frota, contratos e risco operacional, com foco em decisao rapida.
              Periodo atual: <strong>{data?.period.label ?? 'Ultimos 12 meses'}</strong>.
            </p>
            <div className="dashboard-hero-badges">
              {heroSignals.map((signal) => (
                <span key={signal.label} className="dashboard-hero-badge">
                  <span style={{ color: 'var(--text-muted)' }}>{signal.label}</span>
                  <strong>{signal.value}</strong>
                </span>
              ))}
            </div>
          </div>

          <div className="dashboard-hero-panel">
            <div className="dashboard-hero-panel-header">
              <div className="dashboard-hero-panel-title">
                <span>Resumo consolidado</span>
                <strong>{hasExecutiveData ? 'Indicadores consolidados ativos' : 'Indicadores operacionais ativos'}</strong>
              </div>
              <StatusBadge
                label={hasExecutiveData ? 'Executivo' : 'Operacional'}
                tone={hasExecutiveData ? 'success' : 'warning'}
              />
            </div>

            <div className="dashboard-hero-panel-stat">
              <span>Receita consolidada</span>
              <strong>{formatCurrencyCompact(data?.summary.revenue ?? 0)}</strong>
            </div>

            <div className="dashboard-hero-matrix">
              <div className="dashboard-mini-kpi">
                <span>Lucro</span>
                <strong>{formatCurrencyCompact(data?.summary.profit ?? 0)}</strong>
              </div>
              <div className="dashboard-mini-kpi">
                <span>OS em atraso</span>
                <strong>{data?.summary.serviceOrders.overdue ?? 0}</strong>
              </div>
              <div className="dashboard-mini-kpi">
                <span>NFS-e</span>
                <strong>{data?.summary.billing.totalNfse ?? 0}</strong>
              </div>
              <div className="dashboard-mini-kpi">
                <span>Frota ativa</span>
                <strong>{data?.summary.fleet.total ?? 0}</strong>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <FilterBar
        actions={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setStartDate('');
                setEndDate('');
              }}
            >
              Limpar periodo
            </Button>
            <Button onClick={() => void executiveQuery.refetch()}>Atualizar painel</Button>
          </>
        }
      >
        <Input
          label="Inicio"
          type="date"
          value={startDate}
          onChange={(event) => setStartDate(event.target.value)}
        />
        <Input
          label="Fim"
          type="date"
          value={endDate}
          onChange={(event) => setEndDate(event.target.value)}
        />
        <Input
          label="Periodo"
          value={data?.period.label ?? 'Ultimos 12 meses'}
          readOnly
        />
      </FilterBar>

      {executiveQuery.isLoading && overviewQuery.isLoading ? (
        <div className="page-grid">
          <Skeleton height={140} />
          <Skeleton height={320} />
          <Skeleton height={240} />
        </div>
      ) : !data && (executiveQuery.isError || overviewQuery.isError) ? (
        <Alert
          variant="danger"
          title="Painel indisponivel"
          message={getApiErrorMessage(executiveQuery.error ?? overviewQuery.error)}
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                void executiveQuery.refetch();
                void overviewQuery.refetch();
              }}
            >
              Tentar novamente
            </Button>
          }
        />
      ) : data ? (
        <div className="dashboard-shell">
          {!hasExecutiveData ? (
            <Alert
              className="dashboard-compat-banner"
              variant="warning"
              title="Painel operacional temporario"
              message="A consulta executiva nao retornou dados neste momento. O painel esta usando indicadores operacionais enquanto a API consolida as informacoes."
              action={
                <Button variant="secondary" size="sm" onClick={() => void executiveQuery.refetch()}>
                  Revalidar painel
                </Button>
              }
            />
          ) : null}

          <div className="dashboard-section">
            <div className="dashboard-section-head">
              <div>
                <h3>Leitura executiva</h3>
                <p>Indicadores principais e sinais de saude operacional.</p>
              </div>
            </div>

            <Card
              title="Visao consolidada"
              subtitle="Receita, margem e sinais operacionais mais importantes do periodo"
            >
            <div className="metrics-grid" style={{ marginBottom: 16 }}>
              <MetricCard
                label="Receita"
                value={formatCurrencyCompact(data.summary.revenue)}
                subtitle={formatCurrency(data.summary.revenue)}
                variant="info"
                icon={CircleDollarSign}
                trend="up"
                trendValue="Indicador principal"
              />
              <MetricCard
                label="Custos"
                value={formatCurrencyCompact(data.summary.costs)}
                subtitle="Custo operacional consolidado"
                variant="warning"
                icon={TrendingDown}
              />
              <MetricCard
                label="Lucro"
                value={formatCurrencyCompact(data.summary.profit)}
                subtitle={`Margem ${formatPercent(data.summary.marginPercent)}`}
                variant={data.summary.profit >= 0 ? 'success' : 'danger'}
                icon={TrendingUp}
                trend={data.summary.profit >= 0 ? 'up' : 'down'}
                trendValue={formatPercent(data.summary.marginPercent)}
              />
              <MetricCard
                label="Ordens de servico"
                value={data.summary.serviceOrders.total.toLocaleString('pt-BR')}
                subtitle={`${data.summary.serviceOrders.overdue} em atraso`}
                variant="default"
                icon={Layers3}
              />
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 12
              }}
            >
              <div style={highlightTile}>
                <span style={highlightLabel}>Contratos ativos</span>
                <strong style={highlightValue}>{data.summary.billing.activeContracts}</strong>
                <span style={highlightMeta}>
                  {data.summary.billing.expiringContracts30d} vencem em 30 dias
                </span>
              </div>
              <div style={highlightTile}>
                <span style={highlightLabel}>Frota disponivel</span>
                <strong style={highlightValue}>{data.summary.fleet.available}</strong>
                <span style={highlightMeta}>
                  {data.summary.fleet.maintenance} em manutencao programada
                </span>
              </div>
              <div style={highlightTile}>
                <span style={highlightLabel}>NFS-e</span>
                <strong style={highlightValue}>{data.summary.billing.totalNfse}</strong>
                <span style={highlightMeta}>
                  {data.summary.billing.pendingNfse} pendentes de SEFAZ
                </span>
              </div>
            </div>
            </Card>
          </div>

          <div className="dashboard-section">
            <div className="dashboard-section-head">
              <div>
                <h3>Foco operacional</h3>
                <p>Status da fila, produtividade e risco.</p>
              </div>
            </div>

            <div className="metrics-grid">
            <MetricCard
              label="OS abertas"
              value={data.summary.serviceOrders.open}
              subtitle="Em fila de atendimento"
              variant="info"
              icon={Gauge}
            />
            <MetricCard
              label="Em andamento"
              value={data.summary.serviceOrders.inProgress}
              subtitle="Ativas no campo"
              variant="warning"
              icon={ArrowUpRight}
            />
            <MetricCard
              label="Concluidas"
              value={data.summary.serviceOrders.completed}
              subtitle="Finalizadas no periodo"
              variant="success"
              icon={Layers3}
            />
            <MetricCard
              label="Atrasadas"
              value={data.summary.serviceOrders.overdue}
              subtitle="SLA em risco"
              variant="danger"
              icon={ShieldAlert}
            />
            </div>
          </div>

          <div className="dashboard-section">
            <div className="dashboard-section-head">
              <div>
                <h3>Financeiro e frota</h3>
                <p>Visao de caixa, custo e disponibilidade.</p>
              </div>
            </div>

            <div className="metrics-grid">
            <MetricCard
              label="Faturamento"
              value={formatCurrencyCompact(data.summary.revenue)}
              subtitle={formatCurrency(data.summary.revenue)}
              variant="info"
              icon={Landmark}
            />
            <MetricCard
              label="Custos operacionais"
              value={formatCurrencyCompact(data.summary.costs)}
              subtitle="Periodo selecionado"
              variant="warning"
              icon={TrendingDown}
            />
            <MetricCard
              label="Margem"
              value={formatPercent(data.summary.marginPercent)}
              subtitle="Lucro sobre receita"
              variant={data.summary.marginPercent >= 0 ? 'success' : 'danger'}
              icon={TrendingUp}
              trend={data.summary.marginPercent >= 0 ? 'up' : 'down'}
              trendValue={formatPercent(data.summary.marginPercent)}
            />
            <MetricCard
              label="Frota total"
              value={data.summary.fleet.total}
              subtitle={`${data.summary.fleet.blocked} bloqueados`}
              variant="default"
              icon={Truck}
            />
            </div>
          </div>

          <div className="dashboard-section">
            <div className="dashboard-section-head">
              <div>
                <h3>Analise em profundidade</h3>
                <p>Tendencias financeiras, operacionais e de custo.</p>
              </div>
            </div>

            <div className="chart-grid">
            <Card title="Evolucao financeira" subtitle={hasExecutiveData ? 'Receita, custos e lucro ao longo do periodo' : 'Resumo operacional enquanto a rota executiva nao responde'}>
              <div style={{ width: '100%', height: 300, marginTop: 8 }}>
                <ResponsiveContainer>
                  <AreaChart data={data.charts.financialEvolution}>
                    <defs>
                      <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#0f62fe" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#0f62fe" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="costGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#d97706" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#d97706" stopOpacity={0.02} />
                      </linearGradient>
                      <linearGradient id="profitGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#16a34a" stopOpacity={0.35} />
                        <stop offset="100%" stopColor="#16a34a" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} vertical={false} />
                    <XAxis dataKey="period" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={44} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        fontSize: 13,
                        boxShadow: 'var(--shadow-sm)'
                      }}
                      formatter={(value: any) => formatCurrency(Number(value ?? 0))}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--text-soft)' }} />
                    <Area type="monotone" dataKey="revenue" stroke="#0f62fe" fill="url(#revenueGradient)" strokeWidth={2} />
                    <Area type="monotone" dataKey="costs" stroke="#d97706" fill="url(#costGradient)" strokeWidth={2} />
                    <Area type="monotone" dataKey="profit" stroke="#16a34a" fill="url(#profitGradient)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Card>

            <Card title="Distribuicao operacional" subtitle="Status das ordens de servico no periodo">
              <div style={{ width: '100%', height: 300, marginTop: 8 }}>
                <ResponsiveContainer>
                  <BarChart data={serviceOrderStatusTotals}>
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} vertical={false} />
                    <XAxis
                      dataKey="status"
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} width={36} />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        fontSize: 13,
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    />
                    <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                      {serviceOrderStatusTotals.map((entry, index) => (
                        <Cell key={`${entry.status}-${index}`} fill={getStatusShareColor(index)} />
                      ))}
                    </Bar>
                    </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
            </div>
          </div>

          <div className="dashboard-section">
            <div className="chart-grid">
            <Card title="Frota por status" subtitle="Disponibilidade, manutencao e restricoes">
              <div style={{ width: '100%', height: 300, marginTop: 8 }}>
                <ResponsiveContainer>
                  <PieChart>
                    <Pie
                      data={vehicleChartData}
                      dataKey="total"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={64}
                      outerRadius={96}
                      paddingAngle={3}
                    >
                      {vehicleStatusTotals.map((entry, index) => (
                        <Cell key={`${entry.status}-${index}`} fill={getStatusShareColor(index)} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        fontSize: 13,
                        boxShadow: 'var(--shadow-sm)'
                      }}
                    />
                    <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: 'var(--text-soft)' }} />
                    </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
                {vehicleChartData.map((item) => (
                  <StatusBadge
                    key={item.status}
                    label={`${item.label}: ${item.total}`}
                    tone={toBadgeTone(item.status, VEHICLE_STATUS_TONES)}
                  />
                ))}
              </div>
            </Card>

            <Card title="Custos por categoria" subtitle="Alocacao por tipo de despesa">
              <div style={{ width: '100%', height: 300, marginTop: 8 }}>
                <ResponsiveContainer>
                  <BarChart data={costRows} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.12} horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                    <YAxis
                      type="category"
                      dataKey="type"
                      tick={{ fontSize: 11, fill: 'var(--text-muted)' }}
                      axisLine={false}
                      tickLine={false}
                      width={96}
                    />
                    <Tooltip
                      contentStyle={{
                        background: 'var(--surface)',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        fontSize: 13,
                        boxShadow: 'var(--shadow-sm)'
                      }}
                      formatter={(value: any) => formatCurrency(Number(value ?? 0))}
                    />
                    <Bar dataKey="total" radius={[0, 8, 8, 0]} fill="var(--primary)">
                      {costRows.map((entry, index) => (
                        <Cell key={`${entry.type}-${index}`} fill={getStatusShareColor(index)} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>

          <div className="chart-grid">
            <Card title="Top clientes" subtitle="Faturamento concentrado no periodo">
              <div style={{ display: 'grid', gap: 12, marginTop: 8 }}>
                {topClientRows.length === 0 ? (
                  <p style={{ margin: 0, color: 'var(--text-muted)' }}>Nenhum faturamento encontrado.</p>
                ) : (
                  topClientRows.map((client, index) => {
                    const total = topClientRows[0]?.revenue ?? 0;
                    const share = total > 0 ? (client.revenue / total) * 100 : 0;

                    return (
                      <div
                        key={client.clientId}
                        style={{
                          display: 'grid',
                          gap: 8,
                          padding: '12px 14px',
                          border: '1px solid var(--border)',
                          borderRadius: '12px',
                          background: 'linear-gradient(135deg, var(--surface-raised) 0%, var(--surface) 100%)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div>
                            <strong style={{ display: 'block', color: 'var(--text)' }}>{client.clientName}</strong>
                            <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                              {client.invoices} notas fiscais
                            </span>
                          </div>
                          <strong style={{ color: 'var(--primary)' }}>{formatCurrency(client.revenue)}</strong>
                        </div>
                        <div style={{ height: 6, background: 'var(--surface-soft)', borderRadius: 999, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${share}%`,
                              height: '100%',
                              background: getStatusShareColor(index)
                            }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>

            <Card title="Status de contratos e NFS-e" subtitle="Saude do faturamento recorrente">
              <div style={{ display: 'grid', gap: 14, marginTop: 8 }}>
                <div style={{ display: 'grid', gap: 10 }}>
                  {contractStatusTotals.map((item) => (
                    <div key={item.status} style={statusRow}>
                      <div>
                        <StatusBadge label={CONTRACT_STATUS_LABELS[item.status] ?? item.status} tone={toBadgeTone(item.status, CONTRACT_STATUS_TONES)} />
                      </div>
                      <strong>{item.total}</strong>
                    </div>
                  ))}
                </div>
                <div style={{ display: 'grid', gap: 10 }}>
                  {nfseStatusTotals.map((item) => (
                    <div key={item.status} style={statusRow}>
                      <div>
                        <StatusBadge label={NFSE_STATUS_LABELS[item.status] ?? item.status} tone={toBadgeTone(item.status, NFSE_STATUS_TONES)} />
                      </div>
                      <strong>{item.total}</strong>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
            </div>
          </div>

          <div className="dashboard-section">
            <div className="dashboard-section-head">
              <div>
                <h3>Alertas e excecoes</h3>
                <p>Riscos que merecem decisao rapida.</p>
              </div>
            </div>

            <Card title="Alertas estrategicos" subtitle="Pontos que merecem decisao rapida">
            {alerts.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-muted)' }}>Nenhum alerta relevante no periodo.</p>
            ) : (
              <div style={{ display: 'grid', gap: 12 }}>
                {alerts.map((alertItem) => (
                  <div
                    key={`${alertItem.title}-${alertItem.description}`}
                    style={{
                      border: '1px solid var(--border)',
                      borderLeft: `4px solid ${
                        alertItem.level === 'danger' ? 'var(--danger)' : alertItem.level === 'warning' ? 'var(--warning)' : 'var(--info)'
                      }`,
                      borderRadius: 12,
                      background: 'linear-gradient(135deg, var(--surface-raised) 0%, var(--surface) 100%)',
                      padding: '14px 16px',
                      display: 'grid',
                      gap: 6
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
                      <strong>{alertItem.title}</strong>
                      <StatusBadge
                        label={alertItem.level === 'danger' ? 'Critico' : alertItem.level === 'warning' ? 'Atencao' : 'Informativo'}
                        tone={alertItem.level === 'danger' ? 'danger' : alertItem.level === 'warning' ? 'warning' : 'info'}
                      />
                    </div>
                    <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.875rem' }}>{alertItem.description}</p>
                  </div>
                ))}
              </div>
            )}
            </Card>
          </div>

          <div className="dashboard-section">
            <div className="dashboard-section-head">
              <div>
                <h3>Listas recentes</h3>
                <p>Ultimos movimentos de ordens e faturamento.</p>
              </div>
            </div>

            <div className="detail-grid">
            <Card title="Ordens recentes" subtitle="Ultimas OS abertas ou movimentadas">
              <DataTable
                rows={serviceOrderRows}
                loading={false}
                emptyMessage="Nenhuma ordem encontrada."
                rowKey={(row) => row.id}
                columns={[
                  {
                    header: 'OS',
                    cell: (row) => `#${row.orderNumber}`,
                    width: '88px'
                  },
                  {
                    header: 'Titulo',
                    cell: (row) => row.title
                  },
                  {
                    header: 'Status',
                    cell: (row) => (
                      <StatusBadge
                        label={formatStatusLabel(row.status)}
                        tone={formatStatusTone(row.status)}
                      />
                    ),
                    width: '160px'
                  },
                  {
                    header: 'Prioridade',
                    cell: (row) => (
                      <StatusBadge
                        label={PRIORITY_LABELS[row.priority] ?? row.priority}
                        tone={toBadgeTone(row.priority, PRIORITY_TONES)}
                      />
                    ),
                    width: '120px'
                  },
                  {
                    header: 'Cliente',
                    cell: (row) => row.clientName
                  },
                  {
                    header: 'SLA',
                    cell: (row) => (
                      <span style={{ color: row.slaDueAt ? 'var(--text)' : 'var(--text-muted)' }}>
                        {formatRelativeHours(row.slaDueAt)}
                      </span>
                    ),
                    width: '100px'
                  },
                  {
                    header: 'Abertura',
                    cell: (row) => formatDateTime(row.openedAt),
                    width: '120px'
                  }
                ]}
              />
            </Card>

            <Card title="Notas fiscais recentes" subtitle="Ultimas emissoes e validacoes">
              <DataTable
                rows={invoiceRows}
                loading={false}
                emptyMessage="Nenhuma nota encontrada."
                rowKey={(row) => row.id}
                columns={[
                  {
                    header: 'NF',
                    cell: (row) => `#${row.invoiceNumber}`,
                    width: '88px'
                  },
                  {
                    header: 'Cliente',
                    cell: (row) => row.clientName
                  },
                  {
                    header: 'Status',
                    cell: (row) => (
                      <StatusBadge
                        label={INVOICE_STATUS_LABELS[row.status] ?? row.status}
                        tone={toBadgeTone(row.status, INVOICE_STATUS_TONES)}
                      />
                    ),
                    width: '140px'
                  },
                  {
                    header: 'Valor',
                    cell: (row) => formatCurrency(row.netAmount),
                    align: 'right',
                    width: '110px'
                  },
                  {
                    header: 'Emissao',
                    cell: (row) => formatDate(row.issueDate),
                    width: '110px'
                  }
                ]}
              />
            </Card>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const highlightTile: React.CSSProperties = {
  border: '1px solid var(--border)',
  borderRadius: 14,
  padding: '14px 16px',
  background: 'linear-gradient(135deg, var(--surface-raised) 0%, var(--surface) 100%)',
  display: 'grid',
  gap: 4
};

const highlightLabel: React.CSSProperties = {
  color: 'var(--text-muted)',
  fontSize: '0.75rem',
  textTransform: 'uppercase',
  letterSpacing: '0.08em',
  fontWeight: 700
};

const highlightValue: React.CSSProperties = {
  color: 'var(--text)',
  fontSize: '1.5rem',
  lineHeight: 1.1,
  fontWeight: 700
};

const highlightMeta: React.CSSProperties = {
  color: 'var(--text-soft)',
  fontSize: '0.85rem'
};

const statusRow: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
  padding: '10px 0',
  borderBottom: '1px solid var(--border-subtle)'
};
