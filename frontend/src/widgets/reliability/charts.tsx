import React from 'react';
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell
} from 'recharts';
import styles from './reliability-widgets.module.css';

interface MTTRTrendDataPoint {
  date: string;
  mttr: number;
}

interface MTBFTrendDataPoint {
  date: string;
  mtbf: number;
}

interface ParetoDataPoint {
  failureType: string;
  frequency: number;
  percentage: number;
  avgRepairTime: number;
}

interface AssetCriticalityData {
  assetId: string;
  assetName: string;
  criticalityScore: number;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  mtbf: number;
  mttr: number;
  availability: number;
  riskFactors: string[];
}

interface ABCAsset {
  assetId: string;
  assetName: string;
  criticalityScore: number;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  mtbf: number;
  mttr: number;
  availability: number;
}

interface ABCCurveData {
  A: ABCAsset[];
  B: ABCAsset[];
  C: ABCAsset[];
  insights: string[];
}

function formatNumericTooltip(value: number | string | undefined, unit: string): [string, string] {
  return [`${Number(value ?? 0).toFixed(0)} ${unit}`, unit];
}

export function MTTRChart({ data }: { data: MTTRTrendDataPoint[] }): React.JSX.Element {
  return (
    <div className={styles.mttrChart}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickFormatter={(date: string) => new Date(date).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
          />
          <YAxis label={{ value: 'Minutos', angle: -90, position: 'insideLeft' }} tick={{ fontSize: 12 }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
            formatter={((value: unknown) => formatNumericTooltip(value as number | string | undefined, 'min')) as any}
            labelFormatter={((label: unknown) => new Date(String(label)).toLocaleDateString('pt-BR')) as any}
          />
          <Legend />
          <Line type="monotone" dataKey="mttr" name="MTTR" stroke="#ef4444" strokeWidth={2} dot={{ fill: '#ef4444', r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MTBFChart({ data }: { data: MTBFTrendDataPoint[] }): React.JSX.Element {
  return (
    <div className={styles.mtbfChart}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="date"
            tick={{ fontSize: 12 }}
            tickFormatter={(date: string) => new Date(date).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
          />
          <YAxis label={{ value: 'Horas', angle: -90, position: 'insideLeft' }} tick={{ fontSize: 12 }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
            formatter={((value: unknown) => formatNumericTooltip(value as number | string | undefined, 'h')) as any}
            labelFormatter={((label: unknown) => new Date(String(label)).toLocaleDateString('pt-BR')) as any}
          />
          <Legend />
          <Line type="monotone" dataKey="mtbf" name="MTBF" stroke="#10b981" strokeWidth={2} dot={{ fill: '#10b981', r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function FailureParetoChart({ data }: { data: ParetoDataPoint[] }): React.JSX.Element {
  const colors = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981'];

  return (
    <div className={styles.paretoChart}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis
            dataKey="failureType"
            tick={{ fontSize: 12 }}
            tickFormatter={(type: string) => {
              const labels: Record<string, string> = {
                ELECTRICAL: 'Elétrica',
                MECHANICAL: 'Mecânica',
                SENSOR: 'Sensor',
                HYDRAULIC: 'Hidráulica',
                PNEUMATIC: 'Pneumática',
                CONTROL: 'Controle',
                OTHER: 'Outro'
              };
              return labels[type] || type;
            }}
          />
          <YAxis yAxisId="left" label={{ value: 'Frequência', angle: -90, position: 'insideLeft' }} tick={{ fontSize: 12 }} />
          <YAxis yAxisId="right" orientation="right" label={{ value: 'Percentual %', angle: 90, position: 'insideRight' }} tick={{ fontSize: 12 }} />
          <Tooltip
            contentStyle={{ backgroundColor: '#fff', border: '1px solid #e5e7eb', borderRadius: '6px' }}
            formatter={((value: number | string | undefined, name: string) => {
              if (name === 'frequency') return [String(value ?? 0), 'Frequência'];
              if (name === 'percentage') return [`${String(value ?? 0)}%`, 'Percentual'];
              return [String(value ?? ''), name];
            }) as any}
          />
          <Legend />
          <Bar yAxisId="left" dataKey="frequency" name="Frequência" radius={[8, 8, 0, 0]}>
            {data.map((_, index) => (
              <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
            ))}
          </Bar>
          <Line yAxisId="right" type="monotone" dataKey="percentage" name="Acumulado %" stroke="#1f2937" strokeWidth={2} dot={{ fill: '#1f2937', r: 4 }} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AssetCriticalityRanking({ assets }: { assets: AssetCriticalityData[] }): React.JSX.Element {
  return (
    <div className={styles.criticalityRanking}>
      <table className={styles.rankingTable}>
        <thead>
          <tr className={styles.rankingHeaderRow}>
            <th className={styles.rankingHeaderCell}>Ativo</th>
            <th className={styles.rankingHeaderCell}>Score</th>
            <th className={styles.rankingHeaderCell}>Nível</th>
            <th className={styles.rankingHeaderCell}>MTBF</th>
            <th className={styles.rankingHeaderCell}>MTTR</th>
            <th className={styles.rankingHeaderCell}>Disponibilidade</th>
            <th className={styles.rankingHeaderCell}>Fatores de Risco</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => (
            <tr key={asset.assetId} className={styles.rankingBodyRow}>
              <td className={`${styles.rankingCell} ${styles.assetName}`}>{asset.assetName}</td>
              <td className={`${styles.rankingCell} ${styles.criticalityScore} ${styles[`criticality-${asset.level.toLowerCase()}` as keyof typeof styles]}`}>
                {asset.criticalityScore.toFixed(1)}
              </td>
              <td className={styles.rankingCell}>
                <span className={`${styles.levelBadge} ${styles[`levelBadge-${asset.level.toLowerCase()}` as keyof typeof styles]}`}>
                  {asset.level}
                </span>
              </td>
              <td className={styles.rankingCell}>{asset.mtbf}h</td>
              <td className={styles.rankingCell}>{asset.mttr}m</td>
              <td className={styles.rankingCell}>{(asset.availability * 100).toFixed(1)}%</td>
              <td className={styles.rankingCell}>
                <div className={styles.riskFactors}>
                  {asset.riskFactors.length > 0 ? (
                    asset.riskFactors.map((factor, idx) => (
                      <span key={idx} className={styles.riskTag}>
                        {factor}
                      </span>
                    ))
                  ) : (
                    <span style={{ color: '#10b981' }}>✓ Sem riscos detectados</span>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ABCCurveChart({ data }: { data: ABCCurveData }): React.JSX.Element {
  return (
    <div className={styles.abcCurveChart}>
      <div className={styles.abcCurveGrid}>
        <div className={`${styles.abcCategory} ${styles.abcA}`}>
          <div className={styles.abcCategoryHeader}>
            <span className={styles.abcCategoryLabel}>A</span>
            <span style={{ fontSize: '13px', color: '#6b7280' }}>
              {data.A.length} ativo(s) - 80% do impacto
            </span>
          </div>
          {data.A.map((asset) => (
            <div key={asset.assetId} className={styles.abcAssetItem}>
              <div className={styles.abcAssetName}>{asset.assetName}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                Score: {asset.criticalityScore.toFixed(1)} | MTBF: {asset.mtbf}h
              </div>
            </div>
          ))}
        </div>

        <div className={`${styles.abcCategory} ${styles.abcB}`}>
          <div className={styles.abcCategoryHeader}>
            <span className={styles.abcCategoryLabel}>B</span>
            <span style={{ fontSize: '13px', color: '#6b7280' }}>
              {data.B.length} ativo(s) - 15% do impacto
            </span>
          </div>
          {data.B.map((asset) => (
            <div key={asset.assetId} className={styles.abcAssetItem}>
              <div className={styles.abcAssetName}>{asset.assetName}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                Score: {asset.criticalityScore.toFixed(1)} | MTBF: {asset.mtbf}h
              </div>
            </div>
          ))}
        </div>

        <div className={`${styles.abcCategory} ${styles.abcC}`}>
          <div className={styles.abcCategoryHeader}>
            <span className={styles.abcCategoryLabel}>C</span>
            <span style={{ fontSize: '13px', color: '#6b7280' }}>
              {data.C.length} ativo(s) - 5% do impacto
            </span>
          </div>
          {data.C.map((asset) => (
            <div key={asset.assetId} className={styles.abcAssetItem}>
              <div className={styles.abcAssetName}>{asset.assetName}</div>
              <div style={{ fontSize: '12px', color: '#9ca3af' }}>
                Score: {asset.criticalityScore.toFixed(1)} | MTBF: {asset.mtbf}h
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.abcInsights}>
        <p className={styles.abcInsightsTitle}>📋 Recomendações</p>
        <ul className={styles.abcInsightsList}>
          {data.insights.map((insight, idx) => (
            <li key={idx}>{insight}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
