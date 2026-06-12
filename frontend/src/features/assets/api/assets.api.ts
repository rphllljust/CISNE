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
  assetTag?: string;
  serialNumber?: string;
  category: string;
  model?: string;
  manufacturer?: string;
  brand?: string;
  status: AssetStatus;
  condition: AssetCondition;
  location?: string;
  acquisitionDate?: string;
  acquisitionCost?: number;
  purchaseDate?: string;
  warrantyUntil?: string;
  depreciationEndDate?: string;
  warrantyExpiresAt?: string;
  nextMaintenanceAt?: string;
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
  startedAt?: string;
  completedAt?: string;
  finishedAt?: string;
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

export interface AssetSummary {
  total: number;
  available: number;
  inUse: number;
  maintenance: number;
  inactive: number;
  retired: number;
  dueSoon: number;
  overdueMaintenance: number;
  totalValue: number;
  unassigned: number;
  alertAssets: number;
}

export interface AssetReportCategoryRow {
  category: string;
  total: number;
  totalValue: number;
  active: number;
  maintenance: number;
  retired: number;
}

export interface AssetReportStatusRow {
  status: AssetStatus;
  total: number;
  totalValue: number;
}

export interface AssetReportResponsibleRow {
  assignedTechnicianId: string | null;
  assignedTechnicianName: string;
  total: number;
  totalValue: number;
  active: number;
  maintenance: number;
}

export interface AssetReport {
  period: {
    search?: string;
    status?: string;
    category?: string;
  };
  totals: AssetSummary;
  byCategory: AssetReportCategoryRow[];
  byStatus: AssetReportStatusRow[];
  byResponsible: AssetReportResponsibleRow[];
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
  summary: () => ['assets', 'summary'] as const,
  report: (p: object) => ['assets', 'report', p] as const,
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

export function useAssetSummary() {
  return useQuery({
    queryKey: KEYS.summary(),
    queryFn: async () => {
      const { data } = await httpClient.get<AssetSummary>('/assets/summary');
      return data;
    }
  });
}

export function useAssetReport(filter: AssetsFilter) {
  return useQuery({
    queryKey: KEYS.report(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<AssetReport>('/assets/reports', { params: filter });
      return data;
    },
    enabled: false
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
