import { apiClient } from '@/shared/lib/api-client';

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

export const driversApi = {
  list: (status?: string) =>
    apiClient.get<Driver[]>('/drivers', { params: { status } }),

  getById: (id: string) =>
    apiClient.get<Driver>(`/drivers/${id}`),

  create: (data: CreateDriverDTO) =>
    apiClient.post<Driver>('/drivers', data),

  update: (id: string, data: UpdateDriverDTO) =>
    apiClient.put<Driver>(`/drivers/${id}`, data),

  delete: (id: string) =>
    apiClient.delete(`/drivers/${id}`),

  getAvailable: () =>
    apiClient.get<Driver[]>('/drivers/available'),
};
