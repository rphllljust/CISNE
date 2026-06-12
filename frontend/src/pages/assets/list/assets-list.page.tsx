import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Download, FileText, RefreshCw, ShieldAlert, Wrench, Warehouse } from 'lucide-react';

import { useAssetReport, useAssetSummary, useAssets } from '@/features/assets/api/assets.api';
import { assetConditionLabel, assetStatusLabel, assetStatusTone } from '@/features/assets/ui/asset-metadata';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { appRoutes } from '@/shared/constants/routes';
import { formatDate, formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  MetricCard,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';

import '../../pages.css';

const conditionOptions: Array<{ value: string; label: string }> = [
  { value: '', label: 'Todas condicoes' },
  { value: 'NEW', label: 'Novo' },
  { value: 'GOOD', label: 'Bom' },
  { value: 'FAIR', label: 'Regular' },
  { value: 'POOR', label: 'Ruim' },
  { value: 'DAMAGED', label: 'Danificado' }
];

function formatCurrency(value: number | null | undefined): string {
  if (value == null) {
    return '-';
  }

  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function AssetsListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const [referenceDate] = useState(() => new Date());
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [condition, setCondition] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  const filter = useMemo(
    () => ({
      page,
      limit: 20,
      search: search || undefined,
      status: status || undefined,
      condition: condition || undefined,
      category: category || undefined
    }),
    [page, search, status, condition, category]
  );

  const assetsQuery = useAssets(filter);
  const summaryQuery = useAssetSummary();
  const reportQuery = useAssetReport(filter);

  const rows = useMemo(() => assetsQuery.data?.items ?? [], [assetsQuery.data]);
  const meta = assetsQuery.data?.meta;

  const localSummary = useMemo(() => {
    return rows.reduce(
      (acc, asset) => {
        const nextMaintenanceAt = asset.nextMaintenanceAt ? new Date(asset.nextMaintenanceAt).getTime() : null;
        const now = referenceDate.getTime();

        acc.total += 1;
        acc.totalValue += Number(asset.acquisitionCost ?? 0);
        if (asset.status === 'IN_STOCK') acc.available += 1;
        if (asset.status === 'IN_USE') acc.inUse += 1;
        if (asset.status === 'MAINTENANCE') acc.maintenance += 1;
        if (asset.status === 'RETIRED') acc.inactive += 1;
        if (asset.status === 'DISPOSED') acc.retired += 1;
        if (!asset.assignedTechnicianId) acc.unassigned += 1;
        if (nextMaintenanceAt != null && nextMaintenanceAt < now) acc.overdueMaintenance += 1;
        if (nextMaintenanceAt != null && nextMaintenanceAt - now <= 1000 * 60 * 60 * 24 * 30) acc.dueSoon += 1;
        if (asset.condition === 'POOR' || asset.condition === 'DAMAGED') acc.alertAssets += 1;
        return acc;
      },
      {
        total: 0,
        available: 0,
        inUse: 0,
        maintenance: 0,
        inactive: 0,
        retired: 0,
        dueSoon: 0,
        overdueMaintenance: 0,
        totalValue: 0,
        unassigned: 0,
        alertAssets: 0
      }
    );
  }, [referenceDate, rows]);

  const summary = summaryQuery.data ?? localSummary;

  const exportRows = useMemo(
    () =>
      rows.map((asset) => ({
        'Codigo patrimonial': asset.code ?? asset.assetTag ?? '-',
        'Nome do ativo': asset.name,
        Categoria: asset.category,
        'Marca / Modelo': [asset.manufacturer ?? asset.brand, asset.model].filter(Boolean).join(' · ') || '-',
        'Placa / Identificacao': asset.serialNumber ?? '-',
        Localizacao: asset.location ?? '-',
        Responsavel: asset.assignedTechnicianId ?? '-',
        Status: assetStatusLabel[asset.status] ?? asset.status,
        Condicao: assetConditionLabel[asset.condition] ?? asset.condition,
        'Proxima manutencao': asset.nextMaintenanceAt ? formatDateTime(asset.nextMaintenanceAt) : '-',
        'Valor patrimonial': formatCurrency(asset.acquisitionCost ?? null)
      })),
    [rows]
  );

  function handleExport(): void {
    const csvHeader = Object.keys(exportRows[0] ?? {}).join(';');
    const csvBody = exportRows
      .map((row) => Object.values(row).map((value) => `"${String(value).replace(/"/g, '""')}"`).join(';'))
      .join('\n');
    downloadTextFile(`ativos-${new Date().toISOString().slice(0, 10)}.csv`, `${csvHeader}\n${csvBody}`);
  }

  async function handleReport(): Promise<void> {
    const { data } = await reportQuery.refetch();
    const report = data ?? {
      period: { search, status, category },
      totals: summary,
      byCategory: [],
      byStatus: [],
      byResponsible: []
    };

    const detailedWindow = window.open('', '_blank', 'width=1280,height=900');
    if (!detailedWindow) {
      return;
    }

    const issuedAt = new Date();
    const filterTags = [
      search ? `Busca: ${search}` : null,
      status ? `Status: ${assetStatusLabel[status as keyof typeof assetStatusLabel] ?? status}` : null,
      category ? `Categoria: ${category}` : null,
      condition ? `Condicao: ${condition}` : null
    ].filter(Boolean) as string[];

    detailedWindow.document.write(`
      <html>
        <head>
          <title>Relatorio de Ativos</title>
          <style>
            :root {
              color-scheme: light;
              --ink: #0f172a;
              --muted: #64748b;
              --line: #dbe3ee;
              --panel: #ffffff;
              --soft: #f8fafc;
            }
            * { box-sizing: border-box; }
            body {
              margin: 0;
              font-family: Inter, Arial, sans-serif;
              color: var(--ink);
              background:
                radial-gradient(circle at top left, rgba(29, 78, 216, 0.08), transparent 28%),
                linear-gradient(180deg, #f8fbff 0%, #ffffff 45%, #f8fafc 100%);
            }
            .page { max-width: 1200px; margin: 0 auto; padding: 32px; }
            .hero {
              display: grid;
              gap: 18px;
              padding: 28px;
              border: 1px solid var(--line);
              border-radius: 24px;
              background: rgba(255, 255, 255, 0.84);
              box-shadow: 0 14px 40px rgba(15, 23, 42, 0.06);
              margin-bottom: 24px;
            }
            .eyebrow {
              text-transform: uppercase;
              letter-spacing: 0.18em;
              font-size: 11px;
              color: var(--muted);
              font-weight: 700;
            }
            h1 { margin: 0; font-size: 32px; line-height: 1.05; }
            .subtitle {
              margin: 0;
              color: var(--muted);
              font-size: 14px;
              line-height: 1.6;
              max-width: 840px;
            }
            .hero-meta {
              display: flex;
              flex-wrap: wrap;
              gap: 10px 14px;
              align-items: center;
              justify-content: space-between;
            }
            .meta-chip-row { display: flex; flex-wrap: wrap; gap: 8px; }
            .chip {
              padding: 7px 12px;
              border-radius: 999px;
              border: 1px solid var(--line);
              background: #fff;
              font-size: 12px;
              color: var(--muted);
              white-space: nowrap;
            }
            .stamp { font-size: 12px; color: var(--muted); }
            .grid {
              display: grid;
              grid-template-columns: repeat(5, minmax(0, 1fr));
              gap: 14px;
              margin-bottom: 24px;
            }
            .card {
              background: var(--panel);
              border: 1px solid var(--line);
              border-radius: 20px;
              padding: 18px;
              box-shadow: 0 10px 24px rgba(15, 23, 42, 0.04);
            }
            .card-label {
              color: var(--muted);
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 0.14em;
              margin-bottom: 10px;
              font-weight: 700;
            }
            .card-value { font-size: 24px; font-weight: 800; line-height: 1.1; }
            .card-subtitle { margin-top: 8px; color: var(--muted); font-size: 12px; }
            .section {
              background: rgba(255, 255, 255, 0.92);
              border: 1px solid var(--line);
              border-radius: 24px;
              padding: 22px;
              box-shadow: 0 12px 32px rgba(15, 23, 42, 0.05);
              margin-bottom: 20px;
            }
            .section-header {
              display: flex;
              justify-content: space-between;
              gap: 12px;
              align-items: baseline;
              margin-bottom: 14px;
            }
            .section-title { margin: 0; font-size: 18px; }
            .section-note { margin: 0; color: var(--muted); font-size: 12px; }
            table { width: 100%; border-collapse: separate; border-spacing: 0; overflow: hidden; }
            th {
              text-align: left;
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 0.08em;
              color: var(--muted);
              padding: 12px 14px;
              border-bottom: 1px solid var(--line);
              background: var(--soft);
            }
            td {
              padding: 13px 14px;
              border-bottom: 1px solid var(--line);
              font-size: 13px;
              vertical-align: top;
            }
            tbody tr:nth-child(even) td { background: #fafcff; }
            .empty { text-align: center; color: var(--muted); padding: 20px 14px; }
            .footer {
              margin-top: 22px;
              color: var(--muted);
              font-size: 11px;
              text-align: center;
            }
            @media print {
              body { background: #fff; }
              .page { padding: 0; }
              .hero, .section, .card { box-shadow: none; }
              .section, .hero { break-inside: avoid; }
              .grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
            }
          </style>
        </head>
        <body>
          <div class="page">
            <header class="hero">
              <div>
                <div class="eyebrow">Relatorio executivo</div>
                <h1>Ativos</h1>
                <p class="subtitle">Acompanhe o ciclo de vida dos equipamentos, agenda de manutencao e inventario. Este relatorio consolida o parque patrimonial, a distribuicao por categoria, status e responsaveis operacionais.</p>
              </div>
              <div class="hero-meta">
                <div class="meta-chip-row">
                  <span class="chip">Emitido em: ${escapeHtml(formatDate(issuedAt))} ${escapeHtml(issuedAt.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }))}</span>
                  ${filterTags.length ? filterTags.map((tag) => `<span class="chip">${escapeHtml(tag)}</span>`).join('') : '<span class="chip">Sem filtros aplicados</span>'}
                </div>
                <div class="stamp">Pagina gerada automaticamente pelo sistema</div>
              </div>
            </header>

            <section class="grid">
              <div class="card"><div class="card-label">Total</div><div class="card-value">${report.totals.total}</div><div class="card-subtitle">Ativos cadastrados</div></div>
              <div class="card"><div class="card-label">Disponiveis</div><div class="card-value">${report.totals.available}</div><div class="card-subtitle">Prontos para uso</div></div>
              <div class="card"><div class="card-label">Em uso</div><div class="card-value">${report.totals.inUse}</div><div class="card-subtitle">Vinculados a operacao</div></div>
              <div class="card"><div class="card-label">Manutencao</div><div class="card-value">${report.totals.maintenance}</div><div class="card-subtitle">Intervencoes ativas</div></div>
              <div class="card"><div class="card-label">Patrimonio</div><div class="card-value">${formatCurrency(report.totals.totalValue)}</div><div class="card-subtitle">Valor consolidado</div></div>
              <div class="card"><div class="card-label">Atrasadas</div><div class="card-value">${report.totals.overdueMaintenance}</div><div class="card-subtitle">Manutencoes vencidas</div></div>
              <div class="card"><div class="card-label">Vencendo</div><div class="card-value">${report.totals.dueSoon}</div><div class="card-subtitle">Proximos 30 dias</div></div>
              <div class="card"><div class="card-label">Sem responsavel</div><div class="card-value">${report.totals.unassigned}</div><div class="card-subtitle">Sem tecnico vinculado</div></div>
              <div class="card"><div class="card-label">Inativos</div><div class="card-value">${report.totals.inactive}</div><div class="card-subtitle">Fora da operacao</div></div>
              <div class="card"><div class="card-label">Baixados</div><div class="card-value">${report.totals.retired}</div><div class="card-subtitle">Encerrados</div></div>
            </section>

            <section class="section">
              <div class="section-header">
                <h2 class="section-title">Por categoria</h2>
                <p class="section-note">Quantidade, valor e distribuicao operacional</p>
              </div>
              <table>
                <thead>
                  <tr><th>Categoria</th><th>Total</th><th>Valor</th><th>Ativos</th><th>Manutencao</th><th>Baixados</th></tr>
                </thead>
                <tbody>
                  ${report.byCategory.length ? report.byCategory.map((row) => `
                    <tr>
                      <td>${escapeHtml(row.category)}</td>
                      <td>${row.total}</td>
                      <td>${formatCurrency(row.totalValue)}</td>
                      <td>${row.active}</td>
                      <td>${row.maintenance}</td>
                      <td>${row.retired}</td>
                    </tr>
                  `).join('') : '<tr><td class="empty" colspan="6">Nenhum dado para os filtros atuais.</td></tr>'}
                </tbody>
              </table>
            </section>

            <section class="section">
              <div class="section-header">
                <h2 class="section-title">Por status</h2>
                <p class="section-note">Visao por estado operacional do ativo</p>
              </div>
              <table>
                <thead>
                  <tr><th>Status</th><th>Total</th><th>Valor</th></tr>
                </thead>
                <tbody>
                  ${report.byStatus.length ? report.byStatus.map((row) => `
                    <tr>
                      <td>${escapeHtml(assetStatusLabel[row.status])}</td>
                      <td>${row.total}</td>
                      <td>${formatCurrency(row.totalValue)}</td>
                    </tr>
                  `).join('') : '<tr><td class="empty" colspan="3">Nenhum dado para os filtros atuais.</td></tr>'}
                </tbody>
              </table>
            </section>

            <section class="section">
              <div class="section-header">
                <h2 class="section-title">Por responsavel</h2>
                <p class="section-note">Concentracao patrimonial por tecnico responsavel</p>
              </div>
              <table>
                <thead>
                  <tr><th>Responsavel</th><th>Total</th><th>Valor</th><th>Ativos</th><th>Manutencao</th></tr>
                </thead>
                <tbody>
                  ${report.byResponsible.length ? report.byResponsible.map((row) => `
                    <tr>
                      <td>${escapeHtml(row.assignedTechnicianName)}</td>
                      <td>${row.total}</td>
                      <td>${formatCurrency(row.totalValue)}</td>
                      <td>${row.active}</td>
                      <td>${row.maintenance}</td>
                    </tr>
                  `).join('') : '<tr><td class="empty" colspan="5">Nenhum dado para os filtros atuais.</td></tr>'}
                </tbody>
              </table>
            </section>

            <div class="footer">
              Relatorio consolidado de ativos gerado pelo sistema em ${escapeHtml(formatDate(issuedAt))}.
            </div>
          </div>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    detailedWindow.document.close();
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operations"
        breadcrumbs={<Breadcrumbs items={[{ label: 'Painel', to: appRoutes.dashboard }, { label: 'Ativos' }]} />}
        title="Ativos"
        subtitle="Acompanhe o ciclo de vida dos equipamentos, agenda de manutencao e inventario."
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Link to={appRoutes.assetNew}>
              <Button>Novo Ativo</Button>
            </Link>
            <Button variant="secondary" onClick={handleExport}>
              <Download size={16} /> Exportar
            </Button>
            <Button variant="secondary" onClick={() => void handleReport()}>
              <FileText size={16} /> Relatorio
            </Button>
            <Button variant="secondary" onClick={() => void Promise.all([assetsQuery.refetch(), summaryQuery.refetch()])}>
              <RefreshCw size={16} /> Atualizar
            </Button>
          </div>
        }
      />

      <div style={{ display: 'grid', gap: '1rem' }}>
        <div className="metrics-grid">
          <MetricCard label="Total de ativos" value={summary.total} subtitle="Parque total" icon={Warehouse} />
          <MetricCard label="Ativos disponiveis" value={summary.available} variant="success" subtitle="Prontos para uso" />
          <MetricCard label="Ativos em uso" value={summary.inUse} variant="info" subtitle="Vinculados a operacao" />
          <MetricCard label="Ativos em manutencao" value={summary.maintenance} variant="warning" subtitle="Intervencao em andamento" />
          <MetricCard label="Ativos inativos" value={summary.inactive} subtitle="Fora da operacao" />
          <MetricCard label="Ativos baixados" value={summary.retired} variant="danger" subtitle="Encerrados ou descartados" />
          <MetricCard label="Ativos com manutencao atrasada" value={summary.overdueMaintenance} variant="danger" icon={ShieldAlert} />
          <MetricCard label="Vencendo manutencao" value={summary.dueSoon} variant="warning" icon={Wrench} />
          <MetricCard label="Sem responsavel" value={summary.unassigned} subtitle="Sem tecnico vinculado" />
          <MetricCard label="Valor total patrimonial" value={formatCurrency(summary.totalValue)} variant="info" />
        </div>

        <FilterBar
          actions={
            <Button
              variant="secondary"
              onClick={() => {
                setSearch('');
                setStatus('');
                setCondition('');
                setCategory('');
                setPage(1);
              }}
            >
              Limpar filtros
            </Button>
          }
        >
          <Input label="Busca geral" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Codigo, nome, serie ou marca" />
          <Select
            label="Categoria"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[
              { value: '', label: 'Todas categorias' },
              { value: 'MÁQUINA', label: 'Maquina' },
              { value: 'EQUIPAMENTO', label: 'Equipamento' },
              { value: 'VEÍCULO', label: 'Veiculo' },
              { value: 'AUTOMÓVEL', label: 'Automovel' },
              { value: 'CAMINHÃO', label: 'Caminhao' },
              { value: 'FERRAMENTA', label: 'Ferramenta' },
              { value: 'EMBARCAÇÃO', label: 'Embarcacao' },
              { value: 'ITEM DE APOIO OPERACIONAL', label: 'Item de apoio operacional' },
              { value: 'ITEM ADMINISTRATIVO', label: 'Item administrativo' },
              { value: 'OUTRO', label: 'Outro' }
            ]}
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={[
              { value: '', label: 'Todos status' },
              { value: 'IN_STOCK', label: 'Disponivel' },
              { value: 'IN_USE', label: 'Em uso' },
              { value: 'MAINTENANCE', label: 'Em manutencao' },
              { value: 'RETIRED', label: 'Inativo' },
              { value: 'DISPOSED', label: 'Baixado' }
            ]}
          />
          <Select
            label="Condicao"
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
            options={conditionOptions}
          />
        </FilterBar>
      </div>

      {assetsQuery.isError ? (
        <Alert
          variant="danger"
          title="Nao foi possivel carregar os ativos"
          message={getApiErrorMessage(assetsQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void Promise.all([assetsQuery.refetch(), summaryQuery.refetch()])}>
              Tentar novamente
            </Button>
          }
        />
      ) : null}

      <Card title="Tabela principal de ativos" subtitle="Clique em uma linha para abrir o detalhe operacional.">
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          loading={assetsQuery.isLoading}
          onRowClick={(row) => void navigate(`${appRoutes.assets}/${row.id}`)}
          emptyMessage="Nenhum ativo encontrado para os filtros atuais."
          columns={[
            {
              key: 'code',
              title: 'Codigo patrimonial',
              width: '140px',
              render: (row) => (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                  {row.code ?? row.assetTag ?? '-'}
                </span>
              )
            },
            {
              key: 'name',
              title: 'Nome do ativo',
              render: (row) => (
                <div style={{ display: 'grid', gap: 2 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{row.name}</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                    {[row.manufacturer ?? row.brand, row.model].filter(Boolean).join(' · ') || 'Sem identificacao tecnica'}
                  </span>
                </div>
              )
            },
            {
              key: 'category',
              title: 'Categoria',
              width: '140px',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.category}</span>
            },
            {
              key: 'identifier',
              title: 'Marca/Modelo',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{[row.manufacturer ?? row.brand, row.model].filter(Boolean).join(' · ') || '-'}</span>
            },
            {
              key: 'serialNumber',
              title: 'Placa ou identificacao',
              width: '150px',
              render: (row) => <span style={{ fontSize: '0.8rem', color: 'var(--text-soft)' }}>{row.serialNumber ?? '-'}</span>
            },
            {
              key: 'location',
              title: 'Localizacao',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.location ?? '-'}</span>
            },
            {
              key: 'responsible',
              title: 'Responsavel',
              width: '150px',
              render: (row) => <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{row.assignedTechnicianId ?? '-'}</span>
            },
            {
              key: 'status',
              title: 'Status',
              width: '140px',
              render: (row) => <StatusBadge label={assetStatusLabel[row.status]} tone={assetStatusTone[row.status]} />
            },
            {
              key: 'nextMaintenanceAt',
              title: 'Proxima manutencao',
              width: '165px',
              render: (row) => (
                <span style={{ fontSize: '0.8rem', color: row.nextMaintenanceAt && new Date(row.nextMaintenanceAt) < new Date() ? 'var(--danger)' : 'var(--text-soft)' }}>
                  {row.nextMaintenanceAt ? formatDateTime(row.nextMaintenanceAt) : '-'}
                </span>
              )
            },
            {
              key: 'acquisitionCost',
              title: 'Valor patrimonial',
              width: '150px',
              align: 'right',
              render: (row) => <span style={{ fontSize: '0.845rem', fontWeight: 600 }}>{formatCurrency(row.acquisitionCost ?? null)}</span>
            },
            {
              key: 'actions',
              title: 'Acoes',
              width: '180px',
              align: 'right',
              render: (row) => (
                <div style={{ display: 'flex', gap: '0.4rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                  <Link to={`${appRoutes.assets}/${row.id}`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="secondary">Visualizar</Button>
                  </Link>
                  <Link to={`${appRoutes.assets}/${row.id}/edit`} onClick={(e) => e.stopPropagation()}>
                    <Button size="sm" variant="secondary">Editar</Button>
                  </Link>
                </div>
              )
            }
          ]}
        />

        {!assetsQuery.isLoading && rows.length === 0 ? (
          <div style={{ paddingTop: '1rem' }}>
            <EmptyState
              title="Nenhum ativo encontrado"
              description="Tente alterar os filtros ou criar um novo ativo para comecar o controle patrimonial."
              action={
                <Link to={appRoutes.assetNew}>
                  <Button>Novo Ativo</Button>
                </Link>
              }
            />
          </div>
        ) : null}
      </Card>

      <Pagination meta={meta} loading={assetsQuery.isLoading} onPageChange={setPage} />
    </section>
  );
}
