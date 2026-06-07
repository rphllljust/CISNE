import { useQuery } from '@tanstack/react-query';

import type { ServiceOrder } from '@/entities/service-order/types';
import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';
import { queryKeys } from '@/shared/constants/query-keys';

export type ServiceOrderAttachmentCategory = 'BEFORE' | 'AFTER' | 'DOCUMENT' | 'SIGNATURE' | 'OTHER';

export interface ServiceOrderAttachmentInput {
  fileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  checksum?: string;
  category?: ServiceOrderAttachmentCategory;
}

export interface UploadedServiceOrderAttachment extends ServiceOrderAttachmentInput {
  downloadUrl: string;
}

export interface ServiceOrderCatalogResponse {
  categories: Array<{
    id: string;
    code: string;
    name: string;
    description: string | null;
  }>;
  serviceTypes: Array<{
    id: string;
    code: string;
    name: string;
    categoryId: string;
    categoryCode: string;
    categoryName: string;
    subcategory: string | null;
    defaultPriority: ServiceOrder['priority'];
    estimatedDurationMinutes: number;
    active: boolean;
  }>;
}

export interface ServiceOrdersFilter {
  page?: number;
  limit?: number;
  status?: string;
  priority?: string;
  search?: string;
  clientId?: string;
  serviceTypeId?: string;
  assignedTechnicianId?: string;
  assignedTeamId?: string;
  city?: string;
  state?: string;
}

export interface ServiceOrdersSummary {
  total: number;
  open: number;
  inProgress: number;
  completed: number;
  canceled: number;
  estimatedValueTotal: number;
  costValueTotal: number;
  activeRentals: number;
  transportInProgress: number;
}

export interface ServiceOrdersResponse extends PaginatedResult<ServiceOrder> {
  summary: ServiceOrdersSummary;
}

export interface CreateServiceOrderInput {
  clientId: string;
  serviceTypeId: string;
  title: string;
  description: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  estimatedValue?: number;
  assignedTechnicianId?: string;
  assignedTeamId?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  internalNotes?: string;
  customerNotes?: string;
  attachments?: ServiceOrderAttachmentInput[];
  dynamicFields?: Record<string, unknown>;
}

export interface UpdateServiceOrderInput {
  clientId?: string;
  serviceTypeId?: string;
  title?: string;
  description?: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  estimatedValue?: number;
  assignedTechnicianId?: string;
  assignedTeamId?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  internalNotes?: string;
  customerNotes?: string;
  attachments?: ServiceOrderAttachmentInput[];
  dynamicFields?: Record<string, unknown>;
}

export interface ScheduleServiceOrderInput {
  scheduledStart: string;
  scheduledEnd: string;
  technicianId?: string;
  teamId?: string;
  notes?: string;
  rescheduledFromId?: string;
}

export async function createServiceOrder(payload: CreateServiceOrderInput): Promise<ServiceOrder> {
  const { data } = await httpClient.post<ServiceOrder>('/service-orders', payload);
  return data;
}

export async function updateServiceOrder(
  id: string,
  payload: UpdateServiceOrderInput
): Promise<ServiceOrder> {
  const { data } = await httpClient.patch<ServiceOrder>(`/service-orders/${id}`, payload);
  return data;
}

export async function transitionServiceOrderStatus(
  serviceOrderId: string,
  toStatus: string,
  reason?: string
): Promise<ServiceOrder> {
  const { data } = await httpClient.post<ServiceOrder>(
    `/service-orders/${serviceOrderId}/transition-status`,
    { toStatus, reason }
  );
  return data;
}

export async function scheduleServiceOrder(
  id: string,
  payload: ScheduleServiceOrderInput
): Promise<ServiceOrder> {
  const { data } = await httpClient.post<ServiceOrder>(`/service-orders/${id}/schedule`, payload);
  return data;
}

export async function checkInServiceOrder(id: string, at?: string): Promise<ServiceOrder> {
  const { data } = await httpClient.post<ServiceOrder>(`/service-orders/${id}/check-in`, {
    at: at ?? new Date().toISOString()
  });
  return data;
}

export async function checkOutServiceOrder(id: string, at?: string): Promise<ServiceOrder> {
  const { data } = await httpClient.post<ServiceOrder>(`/service-orders/${id}/check-out`, {
    at: at ?? new Date().toISOString()
  });
  return data;
}

export async function duplicateServiceOrder(id: string): Promise<ServiceOrder> {
  const { data } = await httpClient.post<ServiceOrder>(`/service-orders/${id}/duplicate`);
  return data;
}

export async function uploadServiceOrderAttachment(
  file: File,
  category?: ServiceOrderAttachmentCategory
): Promise<UploadedServiceOrderAttachment> {
  const formData = new FormData();
  formData.append('file', file);
  if (category) {
    formData.append('category', category);
  }

  const { data } = await httpClient.post<UploadedServiceOrderAttachment>(
    '/service-orders/attachments/upload',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    }
  );

  return data;
}

export async function deleteUploadedServiceOrderAttachment(storagePath: string): Promise<void> {
  await httpClient.delete('/service-orders/attachments/upload', {
    params: { storagePath }
  });
}

/** @deprecated Use useAllowedTransitions hook instead */
export async function getAllowedTransitions(serviceOrderStatus: string): Promise<string[]> {
  const { data } = await httpClient.get<{ status: string; allowedTransitions: string[] }>(
    `/service-orders/meta/allowed-transitions/${serviceOrderStatus}`
  );
  return data.allowedTransitions;
}

export function useAllowedTransitions(serviceOrderStatus: string) {
  return useQuery({
    queryKey: ['service-orders', 'meta', 'allowed-transitions', serviceOrderStatus],
    queryFn: async () => {
      const { data } = await httpClient.get<{ status: string; allowedTransitions: string[] }>(
        `/service-orders/meta/allowed-transitions/${serviceOrderStatus}`
      );
      return data.allowedTransitions;
    },
    enabled: Boolean(serviceOrderStatus),
    staleTime: 5 * 60_000
  });
}

export function useServiceOrders(filter: ServiceOrdersFilter) {
  return useQuery({
    queryKey: queryKeys.serviceOrders(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<ServiceOrdersResponse>('/service-orders', {
        params: filter
      });
      return data;
    }
  });
}

export function useServiceOrderById(id: string) {
  return useQuery({
    queryKey: queryKeys.serviceOrderById(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ServiceOrder>(`/service-orders/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useServiceOrderCatalog() {
  return useQuery({
    queryKey: ['service-orders', 'catalog'],
    queryFn: async () => {
      const { data } = await httpClient.get<ServiceOrderCatalogResponse>('/service-orders/catalog');
      return data;
    },
    staleTime: 15 * 60_000
  });
}


