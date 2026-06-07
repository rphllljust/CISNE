import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export type AssetStatus = 'IN_STOCK' | 'IN_USE' | 'MAINTENANCE' | 'RETIRED' | 'DISPOSED';
export type AssetCondition = 'NEW' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
export type MaintenanceType = 'PREVENTIVE' | 'CORRECTIVE' | 'INSPECTION' | 'CALIBRATION';
export type MaintenanceStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELED';
export type InventoryTransactionType = 'INBOUND' | 'OUTBOUND' | 'ADJUSTMENT' | 'TRANSFER';

export interface Asset {
  id: string;
  code: string;
  name: string;
  description?: string;
  serialNumber?: string;
  category: string;
  model?: string;
  brand?: string;
  status: AssetStatus;
  condition: AssetCondition;
  location?: string;
  acquisitionDate?: string;
  acquisitionCost?: number;
  warrantyUntil?: string;
  depreciationEndDate?: string;
  nextPreventiveAt?: string;
  lastMaintenanceAt?: string;
  supplierId?: string;
  clientId?: string;
  contractId?: string;
  assignedTeamId?: string;
  assignedTechnicianId?: string;
  active: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  supplier?: { id: string; name: string };
  client?: { id: string; name: string };
  maintenances?: AssetMaintenance[];
  inventoryTransactions?: AssetInventoryTransaction[];
}

export interface AssetMaintenance {
  id: string;
  assetId: string;
  type: MaintenanceType;
  status: MaintenanceStatus;
  description: string;
  scheduledAt: string;
  completedAt?: string;
  technicianId?: string;
  cost?: number;
  notes?: string;
  createdAt: string;
}

export interface AssetInventoryTransaction {
  id: string;
  assetId: string;
  type: InventoryTransactionType;
  quantity: number;
  fromLocation?: string;
  toLocation?: string;
  reference?: string;
  notes?: string;
  occurredAt: string;
  createdAt: string;
}

export interface AssetsFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  condition?: string;
  category?: string;
  supplierId?: string;
  active?: boolean;
}

export interface CreateAssetInput {
  code: string;
  name: string;
  category: string;
  description?: string;
  serialNumber?: string;
  brand?: string;
  model?: string;
  status?: AssetStatus;
  condition?: AssetCondition;
  location?: string;
  acquisitionDate?: string;
  acquisitionCost?: number;
  warrantyUntil?: string;
  depreciationEndDate?: string;
  supplierId?: string;
  clientId?: string;
  contractId?: string;
  assignedTeamId?: string;
  assignedTechnicianId?: string;
  nextPreventiveAt?: string;
  active?: boolean;
  notes?: string;
}

export interface CreateMaintenanceInput {
  type: MaintenanceType;
  status?: MaintenanceStatus;
  description: string;
  scheduledAt: string;
  startedAt?: string;
  finishedAt?: string;
  technicianId?: string;
  cost?: number;
  notes?: string;
}

export interface CreateInventoryTransactionInput {
  type: InventoryTransactionType;
  quantity?: number;
  fromLocation?: string;
  toLocation?: string;
  reference?: string;
  notes?: string;
  occurredAt?: string;
}

const KEYS = {
  list: (p: object) => ['assets', p] as const,
  detail: (id: string) => ['assets', id] as const,
};

export function useAssets(filter: AssetsFilter) {
  return useQuery({
    queryKey: KEYS.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<Asset>>('/assets', { params: filter });
      return data;
    }
  });
}

export function useAssetById(id: string) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Asset>(`/assets/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useCreateAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateAssetInput) => {
      const { data } = await httpClient.post<Asset>('/assets', payload);
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['assets'] })
  });
}

export function useUpdateAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<CreateAssetInput> & { id: string }) => {
      const { data } = await httpClient.patch<Asset>(`/assets/${id}`, payload);
      return data;
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['assets'] })
  });
}

export function useCreateMaintenance() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ assetId, ...payload }: CreateMaintenanceInput & { assetId: string }) => {
      const { data } = await httpClient.post<AssetMaintenance>(`/assets/${assetId}/maintenances`, payload);
      return data;
    },
    onSuccess: (_d, vars) => void qc.invalidateQueries({ queryKey: ['assets', vars.assetId] })
  });
}

export function useCreateInventoryTransaction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ assetId, ...payload }: CreateInventoryTransactionInput & { assetId: string }) => {
      const { data } = await httpClient.post<AssetInventoryTransaction>(`/assets/${assetId}/inventory-transactions`, payload);
      return data;
    },
    onSuccess: (_d, vars) => void qc.invalidateQueries({ queryKey: ['assets', vars.assetId] })
  });
}

export function useDeleteAsset() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await httpClient.delete(`/assets/${id}`);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['assets'] })
  });
}
