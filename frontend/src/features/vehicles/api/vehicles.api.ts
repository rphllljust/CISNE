import { apiClient } from '@/shared/lib/api-client';

export interface Vehicle {
  id: string;
  placa: string;
  chassi: string;
  anoModelo: number;
  km: number;
  status: 'DISPONIVEL' | 'EM_SERVICO' | 'EM_MANUTENCAO' | 'BLOQUEADO';
  proximaManutencao?: string;
  createdAt: string;
}

export interface CreateVehicleDTO {
  placa: string;
  chassi: string;
  anoModelo: number;
  km: number;
  proximaManutencao?: string;
}

export interface UpdateVehicleDTO extends Partial<CreateVehicleDTO> {}

export const vehiclesApi = {
  list: (status?: string) =>
    apiClient.get<Vehicle[]>('/vehicles', { params: { status } }),

  getById: (id: string) =>
    apiClient.get<Vehicle>(`/vehicles/${id}`),

  create: (data: CreateVehicleDTO) =>
    apiClient.post<Vehicle>('/vehicles', data),

  update: (id: string, data: UpdateVehicleDTO) =>
    apiClient.put<Vehicle>(`/vehicles/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/vehicles/${id}`),

  getAvailable: () =>
    apiClient.get<Vehicle[]>('/vehicles/available'),
};
