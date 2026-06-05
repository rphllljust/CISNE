import type { User, Asset } from '@prisma/client';

export enum FailureType {
  ELECTRICAL = 'ELECTRICAL',
  MECHANICAL = 'MECHANICAL',
  HYDRAULIC = 'HYDRAULIC',
  PNEUMATIC = 'PNEUMATIC',
  CONTROL = 'CONTROL',
  SENSOR = 'SENSOR',
  OTHER = 'OTHER'
}

export enum FailureSeverity {
  MINOR = 'MINOR',       // Funciona, mas degradado
  MAJOR = 'MAJOR',       // Parou completamente
  CRITICAL = 'CRITICAL'  // Risco de segurança/ambiente
}

export enum ActionType {
  CORRECTIVE = 'CORRECTIVE',     // Repara falha existente
  PREVENTIVE = 'PREVENTIVE',     // Impede falha futura
  PREDICTIVE = 'PREDICTIVE',     // Detecta degradação
  DETECTIVA = 'DETECTIVA'        // Testa/inspeção
}

export enum RcaMethod {
  FIVE_WHYS = '5-PORQUES',
  ISHIKAWA = 'ISHIKAWA',
  FAULT_TREE = 'ARVORE-FALHAS'
}

export class FailureHistory {
  id!: string;
  assetId!: string;
  serviceOrderId!: string;

  // Identificação
  failureType!: FailureType;
  severity!: FailureSeverity;
  symptoms!: string[];
  detectedAt!: Date;
  detectedById?: string;

  // Análise
  rootCause?: string;
  rootCauseMethod?: RcaMethod;
  rcaDocument?: Record<string, unknown>;

  // Ação
  actionType!: ActionType;
  actionDescription!: string;
  estimatedDowntimeMinutes!: number;

  // Timeline
  failureStartedAt!: Date;
  failureResolvedAt?: Date;
  mttr?: number;  // minutos
  mtbf?: number;  // horas desde última falha

  // Recorrência
  previousOccurrences!: number;
  daysToLastFailure?: number;

  // Relacionamentos
  asset?: Asset;
  detectedBy?: User;

  createdAt!: Date;
  updatedAt!: Date;
}

export class FailureAnalysis {
  id!: string;
  failureHistoryId!: string;

  // Estatística
  mttf!: number;  // Mean Time To Failure (horas)
  mttr!: number;  // Mean Time To Repair (minutos)
  availability!: number;  // MTTF / (MTTF + MTTR)
  reliability!: number;  // Probabilidade de não falhar em 24h

  // Padrões
  failurePattern?: string;  // INCREASING, STABLE, DECREASING, RANDOM
  trend?: string;  // Piorando? Melhorando?

  // Previsão
  predictedNextFailureAt?: Date;
  confidenceLevel?: number;  // 0-1

  // Recomendações
  recommendedAction!: string;
  estimatedCostSavings?: number;

  createdAt!: Date;
  updatedAt!: Date;
}
