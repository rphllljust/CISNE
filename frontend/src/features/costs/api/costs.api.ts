import { apiClient } from '@/shared/lib/api-client';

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

export const costsApi = {
  list: (type?: string) =>
    apiClient.get<Cost[]>('/costs', { params: { type } }),

  getById: (id: string) =>
    apiClient.get<Cost>(`/costs/${id}`),

  create: (data: CreateCostDTO) =>
    apiClient.post<Cost>('/costs', data),

  update: (id: string, data: UpdateCostDTO) =>
    apiClient.put<Cost>(`/costs/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/costs/${id}`),

  getReportByVehicle: (vehicleId: string) =>
    apiClient.get<CostReport>(`/costs/report/by-vehicle/${vehicleId}`),

  getReportByType: () =>
    apiClient.get<CostReport>('/costs/report/by-type'),

  getReportTotal: () =>
    apiClient.get<CostReport>('/costs/report/total'),

  getReportByPeriod: (startDate: string, endDate: string) =>
    apiClient.get<CostReport>('/costs/report/period', { params: { startDate, endDate } }),
};
