import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { cleanParams } from '@/shared/lib/api-params';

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

export interface VehicleFilter {
  status?: string;
  page?: number;
  limit?: number;
}

const vehicleQueryKeys = {
  list: (params: VehicleFilter) => ['vehicles', params] as const,
  detail: (id: string) => ['vehicles', id] as const,
  available: () => ['vehicles', 'available'] as const,
};

export function useVehicles(filter: VehicleFilter = {}) {
  return useQuery({
    queryKey: vehicleQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: Vehicle[]; total: number }>('/vehicles', {
        params: cleanParams(filter),
      });
      return data;
    },
  });
}

export function useVehicleById(id: string) {
  return useQuery({
    queryKey: vehicleQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Vehicle>(`/vehicles/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useAvailableVehicles() {
  return useQuery({
    queryKey: vehicleQueryKeys.available(),
    queryFn: async () => {
      const { data } = await httpClient.get<Vehicle[]>('/vehicles/available');
      return data;
    },
  });
}

export function useCreateVehicle() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateVehicleDTO) => {
      const { data: result } = await httpClient.post<Vehicle>('/vehicles', data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useUpdateVehicle() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateVehicleDTO }) => {
      const { data: result } = await httpClient.put<Vehicle>(`/vehicles/${id}`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export function useDeleteVehicle() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/vehicles/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['vehicles'] });
    },
  });
}

export const vehiclesApi = {
  list: (status?: string) => httpClient.get<{ items: Vehicle[]; total: number }>('/vehicles', { params: cleanParams({ status }) }).then((response) => response.data),
  getById: (id: string) => httpClient.get<Vehicle>(`/vehicles/${id}`).then((response) => response.data),
  create: (data: CreateVehicleDTO) => httpClient.post<Vehicle>('/vehicles', data).then((response) => response.data),
  update: (id: string, data: UpdateVehicleDTO) => httpClient.put<Vehicle>(`/vehicles/${id}`, data).then((response) => response.data),
  delete: (id: string) => httpClient.delete(`/vehicles/${id}`).then(() => undefined)
} as const;
