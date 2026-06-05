import { apiClient } from '@/shared/lib/api-client';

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

export const measurementsApi = {
  list: (contractId?: string) =>
    apiClient.get<Measurement[]>('/measurements', { params: { contractId } }),

  getById: (id: string) =>
    apiClient.get<Measurement>(`/measurements/${id}`),

  create: (data: CreateMeasurementDTO) =>
    apiClient.post<Measurement>('/measurements', data),

  send: (id: string) =>
    apiClient.post(`/measurements/${id}/send`, {}),

  approve: (id: string, data: ApproveMeasurementDTO) =>
    apiClient.post<Measurement>(`/measurements/${id}/approve`, data),

  approvePartial: (id: string, data: ApproveMeasurementDTO) =>
    apiClient.post<Measurement>(`/measurements/${id}/approve-partial`, data),

  reject: (id: string, reason?: string) =>
    apiClient.post(`/measurements/${id}/reject`, { reason }),
};
