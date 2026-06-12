import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import { queryKeys } from '@/shared/constants/query-keys';
import type { PaginatedResult } from '@/shared/types/pagination';

export interface CompanySetting {
  id: string;
  key: string;
  legalName: string;
  tradeName?: string | null;
  taxId: string;
  stateRegistration?: string | null;
  municipalRegistration?: string | null;
  street?: string | null;
  number?: string | null;
  district?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  phone?: string | null;
  email?: string | null;
  website?: string | null;
  legalResponsible?: string | null;
  logoUrl?: string | null;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformSetting {
  id: string;
  section: string;
  key: string;
  value: unknown;
  displayValue?: unknown;
  isSensitive: boolean;
  isCritical: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceDataType {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  module?: string | null;
  isSystem: boolean;
  itemCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReferenceDataItem {
  id: string;
  typeId: string;
  typeCode: string;
  typeName: string;
  code: string;
  name: string;
  description?: string | null;
  module?: string | null;
  isActive: boolean;
  displayOrder: number;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccessControlPermission {
  id: string;
  code: string;
  description?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccessControlRole {
  id: string;
  name: string;
  description?: string | null;
  isSystem: boolean;
  permissions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface AccessControlOverview {
  roles: AccessControlRole[];
  permissions: AccessControlPermission[];
}

export interface IntegrationSetting {
  id: string;
  code: string;
  name: string;
  provider?: string | null;
  environment: string;
  status: string;
  endpointUrl?: string | null;
  credentialsMasked?: string | null;
  metadata?: Record<string, unknown> | null;
  lastTestedAt?: string | null;
  lastTestStatus?: string | null;
  lastError?: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SettingsOverview {
  company: CompanySetting | null;
  platformSettings: PlatformSetting[];
  referenceDataTypes: ReferenceDataType[];
  referenceData: ReferenceDataItem[];
  accessControl: AccessControlOverview;
  integrations: IntegrationSetting[];
}

export interface UpdateSettingsPayload {
  reason?: string;
  company?: Partial<CompanySetting>;
  platformSettings?: Array<{
    section: string;
    key: string;
    value: unknown;
    isSensitive?: boolean;
    isCritical?: boolean;
  }>;
}

export interface CreateReferenceDataTypePayload {
  name: string;
  code?: string;
  description?: string;
  module?: string;
  isSystem?: boolean;
}

export interface UpdateReferenceDataTypePayload {
  name?: string;
  code?: string;
  description?: string;
  module?: string;
  isSystem?: boolean;
}

export interface CreateReferenceDataPayload {
  typeCode: string;
  name: string;
  code?: string;
  description?: string;
  module?: string;
  isActive?: boolean;
  displayOrder?: number;
}

export interface UpdateReferenceDataPayload {
  typeCode?: string;
  name?: string;
  code?: string;
  description?: string;
  module?: string;
  isActive?: boolean;
  displayOrder?: number;
}

export interface UpdateRolePermissionsPayload {
  permissionCodes: string[];
  reason?: string;
}

export interface UpdateIntegrationPayload {
  name?: string;
  provider?: string;
  environment?: string;
  status?: string;
  endpointUrl?: string;
  credentials?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  isActive?: boolean;
}

export interface ReferenceDataFilter {
  page?: number;
  limit?: number;
  search?: string;
  typeCode?: string;
  module?: string;
  isActive?: string;
}

export const settingsQueryKeys = {
  overview: queryKeys.settingsOverview,
  referenceData: (params: object) => queryKeys.settingsReferenceData(params),
  referenceDataTypes: queryKeys.settingsReferenceDataTypes,
  accessControl: queryKeys.settingsAccessControl,
  integrations: queryKeys.settingsIntegrations
};

export function useSettingsOverview() {
  return useQuery({
    queryKey: settingsQueryKeys.overview,
    queryFn: async () => {
      const { data } = await httpClient.get<SettingsOverview>('/settings');
      return data;
    }
  });
}

export function useReferenceData(filter: ReferenceDataFilter) {
  return useQuery({
    queryKey: settingsQueryKeys.referenceData(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<ReferenceDataItem>>('/settings/reference-data', {
        params: filter
      });
      return data;
    }
  });
}

export function useCreateReferenceDataType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateReferenceDataTypePayload) => {
      const { data } = await httpClient.post<ReferenceDataType>('/settings/reference-data-types', payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export function useUpdateReferenceDataType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateReferenceDataTypePayload & { id: string }) => {
      const { data } = await httpClient.patch<ReferenceDataType>(`/settings/reference-data-types/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export function useCreateReferenceData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateReferenceDataPayload) => {
      const { data } = await httpClient.post<ReferenceDataItem>('/settings/reference-data', payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export function useUpdateReferenceData() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateReferenceDataPayload & { id: string }) => {
      const { data } = await httpClient.patch<ReferenceDataItem>(`/settings/reference-data/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateSettingsPayload) => {
      const { data } = await httpClient.put<SettingsOverview>('/settings', payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    }
  });
}

export function useRestoreSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (reason: string) => {
      const { data } = await httpClient.post<SettingsOverview>('/settings/restore-defaults', { reason });
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    }
  });
}

export function useAccessControl() {
  return useQuery({
    queryKey: settingsQueryKeys.accessControl,
    queryFn: async () => {
      const { data } = await httpClient.get<AccessControlOverview>('/settings/access-control');
      return data;
    }
  });
}

export function useUpdateRolePermissions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ roleId, ...payload }: UpdateRolePermissionsPayload & { roleId: string }) => {
      const { data } = await httpClient.put<{ roleId: string; permissions: string[] }>(
        `/settings/access-control/roles/${roleId}`,
        payload
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
      void queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    }
  });
}

export function useIntegrations() {
  return useQuery({
    queryKey: settingsQueryKeys.integrations,
    queryFn: async () => {
      const { data } = await httpClient.get<IntegrationSetting[]>('/settings/integrations');
      return data;
    }
  });
}

export function useUpdateIntegration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateIntegrationPayload & { id: string }) => {
      const { data } = await httpClient.patch<IntegrationSetting>(`/settings/integrations/${id}`, payload);
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export function useTestIntegration() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await httpClient.post<{ id: string; status: string; message: string }>(
        `/settings/integrations/${id}/test`
      );
      return data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['settings'] });
    }
  });
}

export async function exportSettings(): Promise<SettingsOverview> {
  const { data } = await httpClient.get<SettingsOverview>('/settings/export');
  return data;
}
