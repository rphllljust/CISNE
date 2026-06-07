import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { cleanParams } from '@/shared/lib/api-params';

export interface Cost {
  id: string;
  tipo: 'ABASTECIMENTO' | 'MANUTENCAO' | 'MOTORISTA' | 'EQUIPAMENTO' | 'OUTRO';
  descricao: string;
  valor: number;
  dataCusto: string;
  vehicleId?: string;
  createdAt: string;
}

export interface CreateCostDTO {
  tipo: string;
  descricao: string;
  valor: number;
  dataCusto?: string;
  vehicleId?: string;
}

export interface UpdateCostDTO extends Partial<CreateCostDTO> {}

export interface CostReport {
  total: number;
  count: number;
  byType: Record<string, number>;
}

export interface CostFilter {
  type?: string;
  vehicleId?: string;
  page?: number;
  limit?: number;
}

const costQueryKeys = {
  list: (params: CostFilter) => ['costs', params] as const,
  detail: (id: string) => ['costs', id] as const,
  reports: () => ['costs', 'reports'] as const,
  reportByVehicle: (vehicleId: string) => ['costs', 'reports', 'vehicle', vehicleId] as const,
  reportByType: () => ['costs', 'reports', 'type'] as const,
  reportTotal: () => ['costs', 'reports', 'total'] as const,
  reportByPeriod: (startDate: string, endDate: string) => ['costs', 'reports', 'period', startDate, endDate] as const,
};

export function useCosts(filter: CostFilter = {}) {
  return useQuery({
    queryKey: costQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: Cost[]; total: number }>('/costs', {
        params: cleanParams(filter),
      });
      return data;
    },
  });
}

export function useCostById(id: string) {
  return useQuery({
    queryKey: costQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Cost>(`/costs/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCostReportByVehicle(vehicleId: string) {
  return useQuery({
    queryKey: costQueryKeys.reportByVehicle(vehicleId),
    queryFn: async () => {
      const { data } = await httpClient.get<CostReport>(`/costs/report/by-vehicle/${vehicleId}`);
      return data;
    },
    enabled: Boolean(vehicleId),
  });
}

export function useCostReportByType() {
  return useQuery({
    queryKey: costQueryKeys.reportByType(),
    queryFn: async () => {
      const { data } = await httpClient.get<CostReport>('/costs/report/by-type');
      return data;
    },
  });
}

export function useCostReportTotal() {
  return useQuery({
    queryKey: costQueryKeys.reportTotal(),
    queryFn: async () => {
      const { data } = await httpClient.get<CostReport>('/costs/report/total');
      return data;
    },
  });
}

export function useCostReportByPeriod(startDate: string, endDate: string) {
  return useQuery({
    queryKey: costQueryKeys.reportByPeriod(startDate, endDate),
    queryFn: async () => {
      const { data } = await httpClient.get<CostReport>('/costs/report/period', {
        params: { startDate, endDate },
      });
      return data;
    },
    enabled: Boolean(startDate && endDate),
  });
}

export function useCreateCost() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateCostDTO) => {
      const { data: result } = await httpClient.post<Cost>('/costs', data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['costs'] });
    },
  });
}

export function useUpdateCost() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateCostDTO }) => {
      const { data: result } = await httpClient.put<Cost>(`/costs/${id}`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['costs'] });
    },
  });
}

export function useDeleteCost() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/costs/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['costs'] });
    },
  });
}

export const costsApi = {
  list: (filter: CostFilter = {}) => httpClient.get<{ items: Cost[]; total: number }>('/costs', { params: cleanParams(filter) }).then((response) => response.data),
  getById: (id: string) => httpClient.get<Cost>(`/costs/${id}`).then((response) => response.data),
  create: (data: CreateCostDTO) => httpClient.post<Cost>('/costs', data).then((response) => response.data),
  update: (id: string, data: UpdateCostDTO) => httpClient.put<Cost>(`/costs/${id}`, data).then((response) => response.data),
  delete: (id: string) => httpClient.delete(`/costs/${id}`).then(() => undefined)
} as const;
