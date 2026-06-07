import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/shared/api/http-client';
import { cleanParams } from '@/shared/lib/api-params';

export interface Driver {
  id: string;
  nome: string;
  cpf: string;
  cnh: string;
  cnhVencimentoEm: string;
  categoriaCnh: string;
  dataContratacao: string;
  status: 'DISPONIVEL' | 'BLOQUEADO' | 'DOCUMENTO_VENCIDO' | 'INATIVO';
  createdAt: string;
}

export interface CreateDriverDTO {
  nome: string;
  cpf: string;
  cnh: string;
  cnhVencimentoEm: string;
  categoriaCnh: string;
  dataContratacao: string;
}

export interface UpdateDriverDTO extends Partial<CreateDriverDTO> {}

export interface DriverFilter {
  status?: string;
  page?: number;
  limit?: number;
}

const driverQueryKeys = {
  list: (params: DriverFilter) => ['drivers', params] as const,
  detail: (id: string) => ['drivers', id] as const,
  available: () => ['drivers', 'available'] as const,
};

export function useDrivers(filter: DriverFilter = {}) {
  return useQuery({
    queryKey: driverQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: Driver[]; total: number }>('/drivers', {
        params: cleanParams(filter),
      });
      return data;
    },
  });
}

export function useDriverById(id: string) {
  return useQuery({
    queryKey: driverQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Driver>(`/drivers/${id}`);
      return data;
    },
    enabled: Boolean(id),
  });
}

export function useAvailableDrivers() {
  return useQuery({
    queryKey: driverQueryKeys.available(),
    queryFn: async () => {
      const { data } = await httpClient.get<Driver[]>('/drivers/available');
      return data;
    },
  });
}

export function useCreateDriver() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: CreateDriverDTO) => {
      const { data: result } = await httpClient.post<Driver>('/drivers', data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['drivers'] });
    },
  });
}

export function useUpdateDriver() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: UpdateDriverDTO }) => {
      const { data: result } = await httpClient.put<Driver>(`/drivers/${id}`, data);
      return result;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['drivers'] });
    },
  });
}

export function useDeleteDriver() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/drivers/${id}`);
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['drivers'] });
    },
  });
}

export const driversApi = {
  list: (filter: DriverFilter = {}) => httpClient.get<{ items: Driver[]; total: number }>('/drivers', { params: cleanParams(filter) }).then((response) => response.data),
  getById: (id: string) => httpClient.get<Driver>(`/drivers/${id}`).then((response) => response.data),
  create: (data: CreateDriverDTO) => httpClient.post<Driver>('/drivers', data).then((response) => response.data),
  update: (id: string, data: UpdateDriverDTO) => httpClient.put<Driver>(`/drivers/${id}`, data).then((response) => response.data),
  delete: (id: string) => httpClient.delete(`/drivers/${id}`).then(() => undefined)
} as const;
