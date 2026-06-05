import { useQuery, useMutation } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';

export interface TriageScoreResult {
  score: number;
  level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  recommendations: string[];
}

export interface ChecklistTemplate {
  id: string;
  name: string;
  serviceTypeId: string;
  items: Array<{ key: string; description: string; required: boolean }>;
  active: boolean;
}

export interface WorkloadAnalysis {
  technicianId: string;
  technicianName: string;
  openOrders: number;
  scheduledHours: number;
  maxHours: number;
  utilizationRate: number;
}

export interface SlaPlan {
  serviceTypeId: string;
  priority: string;
  resolutionTimeMinutes: number;
  responseTimeMinutes: number;
}

export const operationsQueryKeys = {
  triageScore: (p: object) => ['operations-tools', 'triage', p] as const,
  checklistTemplates: (p: object) => ['operations-tools', 'checklists', p] as const,
  workload: (p: object) => ['operations-tools', 'workload', p] as const,
  slaPlans: (p: object) => ['operations-tools', 'sla-plans', p] as const,
};

export function useTriageScore(params: { description: string; priority?: string }) {
  return useQuery({
    queryKey: operationsQueryKeys.triageScore(params),
    queryFn: async () => {
      const { data } = await httpClient.post<TriageScoreResult>('/operations-tools/basic/triage-score', params);
      return data;
    },
    enabled: Boolean(params.description)
  });
}

export function useChecklistTemplates(filter: { serviceTypeId?: string; active?: boolean }) {
  return useQuery({
    queryKey: operationsQueryKeys.checklistTemplates(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<ChecklistTemplate[]>('/operations-tools/basic/checklist-template', { params: filter });
      return data;
    }
  });
}

export function useWorkloadAnalysis(filter: { teamId?: string; date?: string }) {
  return useQuery({
    queryKey: operationsQueryKeys.workload(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<WorkloadAnalysis[]>('/operations-tools/intermediate/workload', { params: filter });
      return data;
    }
  });
}

export function useSlaPlans() {
  return useQuery({
    queryKey: operationsQueryKeys.slaPlans({}),
    queryFn: async () => {
      const { data } = await httpClient.get<SlaPlan[]>('/operations-tools/intermediate/sla-plan');
      return data;
    }
  });
}
