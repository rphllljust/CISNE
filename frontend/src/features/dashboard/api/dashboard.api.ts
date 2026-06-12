import { useQuery } from '@tanstack/react-query';

import type { DashboardOverview, ExecutiveDashboard } from '@/entities/dashboard/types';
import { httpClient } from '@/shared/api/http-client';
import { queryKeys } from '@/shared/constants/query-keys';

export interface DashboardFilter {
  startDate?: string;
  endDate?: string;
}

async function fetchDashboardOverview(filter: DashboardFilter): Promise<DashboardOverview> {
  const { data } = await httpClient.get<DashboardOverview>('/dashboard/overview', {
    params: filter
  });

  return data;
}

export function useDashboardOverview(filter: DashboardFilter) {
  return useQuery({
    queryKey: queryKeys.dashboardOverview(filter),
    queryFn: () => fetchDashboardOverview(filter)
  });
}

async function fetchExecutiveDashboard(filter: DashboardFilter): Promise<ExecutiveDashboard> {
  const { data } = await httpClient.get<ExecutiveDashboard>('/dashboard/executive', {
    params: filter
  });

  return data;
}

export function useExecutiveDashboard(filter: DashboardFilter) {
  return useQuery({
    queryKey: queryKeys.dashboardExecutive(filter),
    queryFn: () => fetchExecutiveDashboard(filter)
  });
}
