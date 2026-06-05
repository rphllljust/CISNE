import React from 'react';
import { ArrowUp, ArrowDown, TrendingFlat } from 'lucide-react';
import styles from './reliability-widgets.module.css';

interface ReliabilityMetricsCardProps {
  label: string;
  value: number;
  unit: string;
  target: number;
  trend?: number; // percentage change
  description?: string;
}

/**
 * Card de métrica de confiabilidade
 * Mostra valor atual, meta, tendência e descrição
 */
export function ReliabilityMetricsCard({
  label,
  value,
  unit,
  target,
  trend,
  description
}: ReliabilityMetricsCardProps): React.JSX.Element {
  const isMeetingTarget = value >= target * 0.95;
  const trendSign = trend ? (trend > 0 ? '+' : '') : '';

  return (
    <div className={styles.metricsCard}>
      <div className={styles.metricsCardHeader}>
        <h3 className={styles.metricsCardLabel}>{label}</h3>
        {trend !== undefined && (
          <div className={`${styles.trendBadge} ${trend > 0 ? styles.trendUp : trend < 0 ? styles.trendDown : styles.trendFlat}`}>
            {trend > 0 && <ArrowUp size={14} />}
            {trend < 0 && <ArrowDown size={14} />}
            {trend === 0 && <TrendingFlat size={14} />}
            <span>{trendSign}{trend}%</span>
          </div>
        )}
      </div>

      <div className={styles.metricsCardValue}>
        <span className={styles.value}>{value.toFixed(1)}</span>
        <span className={styles.unit}>{unit}</span>
      </div>

      <div className={styles.metricsCardTarget}>
        <span className={styles.targetLabel}>Meta:</span>
        <span className={`${styles.targetValue} ${isMeetingTarget ? styles.targetMet : styles.targetMissed}`}>
          {target}{unit}
        </span>
      </div>

      {description && <p className={styles.description}>{description}</p>}

      {/* Barra de progresso visual */}
      <div className={styles.progressBar}>
        <div
          className={`${styles.progressFill} ${isMeetingTarget ? styles.progressSuccess : styles.progressWarning}`}
          style={{ width: `${Math.min(100, (value / target) * 100)}%` }}
        />
      </div>
    </div>
  );
}
