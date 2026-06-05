import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { cleanParams } from '@/shared/lib/api-params';

export interface Measurement {
  id: string;
  mesPreparo: string;
  status: 'EM_PREPARACAO' | 'ENVIADA' | 'APROVADA' | 'APROVADA_PARCIALMENTE' | 'REJEITADA';
  valorTotal: number;
  valorAprovado: number | null;
  items: MeasurementItem[];
  contractId: string;
  createdAt: string;
}

export interface MeasurementItem {
  id: string;
  quantity: number;
  totalPrice: number;
}

export interface CreateMeasurementDTO {
  contractId: string;
  dataInicio: string;
  dataFim: string;
}

export interface ApproveMeasurementDTO {
  valorAprovado: number;
}

export interface MeasurementFilter {
  contractId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

const measurementQueryKeys = {
  list: (params: MeasurementFilter) => ['measurements', params] as const,
  detail: (id: string) => ['measurements', id] as const,
};

export function useMeasurements(filter: MeasurementFilter = {}) {
  return useQuery({
    queryKey: measurementQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: Measurement[]; total: number }>('/measurements', {
        params: cleanParams(filter),
      });
      return data;
    },
  });
}

export function useMeasurementById(id: string) {
  return useQuery({
    queryKey: measurementQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Measurement>(`/measurements/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateMeasurement() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateMeasurementDTO) => {
      const { data: result } = await httpClient.post<Measurement>('/measurements', data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['measurements'] });
    },
  });
}

export function useSendMeasurement() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.post(`/measurements/${id}/send`, {});
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['measurements'] });
    },
  });
}

export function useApproveMeasurement() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ApproveMeasurementDTO }) => {
      const { data: result } = await httpClient.post<Measurement>(`/measurements/${id}/approve`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['measurements'] });
    },
  });
}

export function useApproveMeasurementPartial() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: ApproveMeasurementDTO }) => {
      const { data: result } = await httpClient.post<Measurement>(`/measurements/${id}/approve-partial`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['measurements'] });
    },
  });
}

export function useRejectMeasurement() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      await httpClient.post(`/measurements/${id}/reject`, { reason });
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['measurements'] });
    },
  });
}
