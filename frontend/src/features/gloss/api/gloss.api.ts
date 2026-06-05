import { apiClient } from '@/shared/lib/api-client';

export interface Gloss {
  id: string;
  motivo: string;
  valorCobrado: number;
  valorAprovado: number;
  status: 'PENDENTE' | 'APROVADA';
  measurementId: string;
  dataCriacao: string;
  createdAt: string;
}

export interface CreateGlossDTO {
  motivo: string;
  valorCobrado: number;
  measurementId: string;
}

export interface UpdateGlossDTO {
  valorAprovado: number;
}

export interface ApproveGlossDTO {
  valorAprovado: number;
}

export const glossApi = {
  list: (status?: string) =>
    apiClient.get<Gloss[]>('/gloss', { params: { status } }),

  getById: (id: string) =>
    apiClient.get<Gloss>(`/gloss/${id}`),

  create: (data: CreateGlossDTO) =>
    apiClient.post<Gloss>('/gloss', data),

  update: (id: string, data: UpdateGlossDTO) =>
    apiClient.put<Gloss>(`/gloss/${id}`, data),

  approve: (id: string, data: ApproveGlossDTO) =>
    apiClient.post<Gloss>(`/gloss/${id}/approve`, data),
};
