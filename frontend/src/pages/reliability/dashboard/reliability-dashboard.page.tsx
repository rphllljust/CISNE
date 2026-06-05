import { useMemo, useState } from 'react';
import {
  Alert,
  Breadcrumbs,
  Button,
  Input,
  PageHeader,
  Skeleton
} from '@/shared/ui';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import {
  ReliabilityMetricsCard,
  MTTRChart,
  MTBFChart,
  FailureParetoChart,
  AssetCriticalityRanking,
  ABCCurveChart
} from '@/widgets/reliability';

import '../../../pages.css';

interface ReliabilityDashboardFilters {
  assetId?: string;
  dayWindow?: number;
}

/**
 * Painel de Confiabilidade (Reliability Dashboard)
 * Mostra MTBF, MTTR, Disponibilidade, Confiabilidade e análises de falhas
 */
export function ReliabilityDashboardPage(): React.JSX.Element {
  const [assetId, setAssetId] = useState('');
  const [dayWindow, setDayWindow] = useState(365);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filters = useMemo(
    () => ({
      assetId: assetId || undefined,
      dayWindow: dayWindow || 365
    }),
    [assetId, dayWindow]
  );

  // Simular dados até ter API implementada
  const mockData = useMemo(
    () => ({
      metrics: {
        mttr: 120,
        mtbf: 240,
        availability: 0.986,
        reliability24h: 0.905,
        recurrenceRate: 15,
        reopenedCount: 3,
        totalServiceOrders: 20
      },
      paretoData: [
        { failureType: 'ELECTRICAL', frequency: 15, percentage: 50, avgRepairTime: 95 },
        { failureType: 'MECHANICAL', frequency: 8, percentage: 27, avgRepairTime: 150 },
        { failureType: 'SENSOR', frequency: 5, percentage: 17, avgRepairTime: 60 },
        { failureType: 'HYDRAULIC', frequency: 2, percentage: 6, avgRepairTime: 200 }
      ],
      mttrTrend: [
        { date: '2026-05-04', mttr: 145 },
        { date: '2026-05-11', mttr: 135 },
        { date: '2026-05-18', mttr: 128 },
        { date: '2026-05-25', mttr: 120 },
        { date: '2026-06-01', mttr: 118 },
        { date: '2026-06-04', mttr: 120 }
      ],
      mtbfTrend: [
        { date: '2026-05-04', mtbf: 200 },
        { date: '2026-05-11', mtbf: 210 },
        { date: '2026-05-18', mtbf: 220 },
        { date: '2026-05-25', mtbf: 235 },
        { date: '2026-06-01', mtbf: 240 },
        { date: '2026-06-04', mtbf: 240 }
      ],
      criticalAssets: [
        {
          assetId: 'asset-1',
          assetName: 'Compressor Industrial-01',
          criticalityScore: 7.8,
          level: 'CRITICAL',
          mtbf: 168,
          mttr: 180,
          availability: 0.92,
          riskFactors: ['Alta frequência de falhas', 'Baixa disponibilidade']
        },
        {
          assetId: 'asset-2',
          assetName: 'Bomba Hidráulica-02',
          criticalityScore: 6.2,
          level: 'HIGH',
          mtbf: 240,
          mttr: 150,
          availability: 0.94,
          riskFactors: ['Falha mensal']
        },
        {
          assetId: 'asset-3',
          assetName: 'Motor Elétrico-03',
          criticalityScore: 4.5,
          level: 'MEDIUM',
          mtbf: 480,
          mttr: 90,
          availability: 0.98,
          riskFactors: []
        }
      ],
      abcCurve: {
        A: [
          {
            assetId: 'asset-1',
            assetName: 'Compressor Industrial-01',
            criticalityScore: 7.8,
            level: 'CRITICAL',
            mtbf: 168,
            mttr: 180,
            availability: 0.92
          }
        ],
        B: [
          {
            assetId: 'asset-2',
            assetName: 'Bomba Hidráulica-02',
            criticalityScore: 6.2,
            level: 'HIGH',
            mtbf: 240,
            mttr: 150,
            availability: 0.94
          }
        ],
        C: [
          {
            assetId: 'asset-3',
            assetName: 'Motor Elétrico-03',
            criticalityScore: 4.5,
            level: 'MEDIUM',
            mtbf: 480,
            mttr: 90,
            availability: 0.98
          }
        ],
        insights: [
          'Classe A: Implementar manutenção preventiva rigorosa',
          'Classe B: Monitoramento periódico',
          'Classe C: Manutenção corretiva quando necessário'
        ]
      }
    }),
    []
  );

  // Simular carregamento
  useState(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);
    return () => clearTimeout(timer);
  });

  const handleClear = () => {
    setAssetId('');
    setDayWindow(365);
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Confiabilidade"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Confiabilidade' }
            ]}
          />
        }
        title="Painel de Confiabilidade"
        subtitle="Análise de MTBF, MTTR, Disponibilidade, Confiabilidade e Engenharia de Confiabilidade"
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <Input
              type="text"
              placeholder="ID do Ativo"
              value={assetId}
              onChange={(e) => setAssetId(e.target.value)}
            />
            <select
              value={dayWindow}
              onChange={(e) => setDayWindow(Number(e.target.value))}
              style={{ padding: '8px 12px', borderRadius: '6px', border: '1px solid #e5e7eb' }}
            >
              <option value={30}>Últimos 30 dias</option>
              <option value={90}>Últimos 90 dias</option>
              <option value={180}>Últimos 180 dias</option>
              <option value={365}>Últimos 12 meses</option>
            </select>
            <Button variant="secondary" onClick={handleClear}>
              Limpar
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="page-grid">
          <Skeleton height={140} />
          <Skeleton height={300} />
          <Skeleton height={300} />
        </div>
      ) : error ? (
        <Alert
          variant="danger"
          title="Erro ao carregar painel"
          message={error}
          action={<Button variant="secondary" size="sm">Tentar novamente</Button>}
        />
      ) : (
        <>
          {/* Métricas Principais */}
          <div className="chart-grid">
            <ReliabilityMetricsCard
              label="MTTR (Mean Time To Repair)"
              value={mockData.metrics.mttr}
              unit="minutos"
              target={120}
              trend={-2}
              description="Tempo médio para reparar uma falha"
            />
            <ReliabilityMetricsCard
              label="MTBF (Mean Time Between Failures)"
              value={mockData.metrics.mtbf}
              unit="horas"
              target={240}
              trend={0}
              description="Tempo médio entre falhas"
            />
            <ReliabilityMetricsCard
              label="Disponibilidade"
              value={mockData.metrics.availability * 100}
              unit="%"
              target={98}
              trend={0.6}
              description="Percentual de tempo que equipamento está operável"
            />
            <ReliabilityMetricsCard
              label="Confiabilidade (24h)"
              value={mockData.metrics.reliability24h * 100}
              unit="%"
              target={95}
              trend={2.5}
              description="Probabilidade de não falhar em 24 horas"
            />
          </div>

          {/* Pareto - Tipos de Falha */}
          <div style={{ marginTop: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
              Análise de Falhas (Curva de Pareto)
            </h2>
            <FailureParetoChart data={mockData.paretoData} />
          </div>

          {/* Tendências */}
          <div className="chart-grid" style={{ marginTop: '24px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
                Tendência MTTR (últimos 30 dias)
              </h3>
              <MTTRChart data={mockData.mttrTrend} />
            </div>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>
                Tendência MTBF (últimos 30 dias)
              </h3>
              <MTBFChart data={mockData.mtbfTrend} />
            </div>
          </div>

          {/* Ranking de Ativos Críticos */}
          <div style={{ marginTop: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
              Ranking de Ativos Críticos
            </h2>
            <AssetCriticalityRanking assets={mockData.criticalAssets} />
          </div>

          {/* Curva ABC */}
          <div style={{ marginTop: '24px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '16px' }}>
              Análise ABC (Distribuição de Criticidade)
            </h2>
            <ABCCurveChart data={mockData.abcCurve} />
          </div>

          {/* Taxa de Reincidência */}
          <div
            style={{
              marginTop: '24px',
              padding: '16px',
              backgroundColor: '#f3f4f6',
              borderRadius: '8px',
              border: '1px solid #e5e7eb'
            }}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>
              Taxa de Reincidência
            </h3>
            <p style={{ fontSize: '14px', color: '#6b7280', marginBottom: '8px' }}>
              {mockData.metrics.reopenedCount} de {mockData.metrics.totalServiceOrders} ordens
              de serviço reabertas ({mockData.metrics.recurrenceRate}%)
            </p>
            {mockData.metrics.recurrenceRate > 15 && (
              <Alert
                variant="warning"
                title="Taxa de reincidência elevada"
                message="Recomenda-se implementar RCA (Root Cause Analysis) para as falhas recorrentes"
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
