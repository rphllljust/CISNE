import { useQuery } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';

export interface ReliabilityMetrics {
  mttr: number;
  mtbf: number;
  availability: number;
  reliability24h: number;
  recurrenceRate: number;
  reopenedCount: number;
  totalServiceOrders: number;
}

export interface ParetoItem {
  failureType: string;
  frequency: number;
  percentage: number;
  avgRepairTime: number;
}

export interface TrendPoint {
  date: string;
  mttr?: number;
  mtbf?: number;
}

export interface CriticalAsset {
  assetId: string;
  assetName: string;
  criticalityScore: number;
  level: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  mtbf: number;
  mttr: number;
  availability: number;
  riskFactors: string[];
}

export interface ABCCurve {
  A: CriticalAsset[];
  B: CriticalAsset[];
  C: CriticalAsset[];
  insights: string[];
}

export interface ReliabilityDashboardData {
  metrics: ReliabilityMetrics;
  paretoData: ParetoItem[];
  mttrTrend: TrendPoint[];
  mtbfTrend: TrendPoint[];
  criticalAssets: CriticalAsset[];
  abcCurve: ABCCurve;
}

export interface ReliabilityFilter {
  assetId?: string;
  dayWindow?: number;
}

export type RCAMethod = 'FIVE_WHYS' | 'ISHIKAWA' | 'FAULT_TREE';
export type RCAStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'VERIFIED';

export interface RCA {
  id: string;
  failureHistoryId: string;
  method: RCAMethod;
  status: RCAStatus;
  rootCause: string;
  initiatedBy: string;
  initiatedAt: string;
  completedAt?: string;
}

export interface RCACreateInput {
  failureHistoryId: string;
  method: RCAMethod;
  problem: string;
  rootCause: string;
  contributingFactors?: string;
  preventiveAction: string;
  correctiveAction: string;
}

export const reliabilityQueryKeys = {
  dashboard: (p: object) => ['reliability', 'dashboard', p] as const,
  rcaList: (p: object) => ['reliability', 'rca', p] as const,
  rcaDetail: (id: string) => ['reliability', 'rca', id] as const,
};

export function useReliabilityDashboard(filter: ReliabilityFilter) {
  return useQuery({
    queryKey: reliabilityQueryKeys.dashboard(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<ReliabilityDashboardData>('/reliability/dashboard', { params: filter });
      return data;
    }
  });
}

export function useRcaList(filter: { page?: number; limit?: number; search?: string; status?: string; method?: string }) {
  return useQuery({
    queryKey: reliabilityQueryKeys.rcaList(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: RCA[]; total: number }>('/reliability/rca', { params: filter });
      return data;
    }
  });
}

export function useRcaById(id: string) {
  return useQuery({
    queryKey: reliabilityQueryKeys.rcaDetail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<RCA>(`/reliability/rca/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}
