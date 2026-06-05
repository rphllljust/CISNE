import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import { cleanParams } from '@/shared/lib/api-params';

export interface Schedule {
  id: string;
  serviceOrderId: string;
  teamId?: string | null;
  technicianId?: string | null;
  scheduledStart: string;
  scheduledEnd: string;
  confirmationStatus: string;
  confirmedAt?: string | null;
  notes?: string | null;
  serviceOrder?: {
    id: string;
    orderNumber: number;
    title: string;
    status: string;
    client?: { name: string } | null;
  } | null;
  technician?: {
    id: string;
    fullName: string;
  } | null;
  team?: {
    id: string;
    name: string;
  } | null;
}

export interface ScheduleFilter {
  startDate?: string;
  endDate?: string;
  technicianId?: string;
  teamId?: string;
  status?: string;
  page?: number;
  limit?: number;
}

export interface CreateScheduleInput {
  serviceOrderId: string;
  teamId?: string | null;
  technicianId?: string | null;
  vehicleId?: string | null;
  driverId?: string | null;
  scheduledStart: string;
  scheduledEnd: string;
  notes?: string;
}

export const scheduleQueryKeys = {
  list: (params: object) => ['schedules', params] as const,
  detail: (id: string) => ['schedules', id] as const
};

export function useSchedules(filter: ScheduleFilter) {
  return useQuery({
    queryKey: scheduleQueryKeys.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: Schedule[]; total: number }>('/service-orders/calendar', {
        params: cleanParams(filter)
      });
      return data;
    }
  });
}

export function useScheduleById(id: string) {
  return useQuery({
    queryKey: scheduleQueryKeys.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Schedule>(`/schedules/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useCreateSchedule() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateScheduleInput) => {
      const { data } = await httpClient.post<Schedule>('/schedules', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['schedules'] });
    }
  });
}

export function useConfirmSchedule() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await httpClient.patch(`/schedules/${id}/confirm`);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['schedules'] });
    }
  });
}
