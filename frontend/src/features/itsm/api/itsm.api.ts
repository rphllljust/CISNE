import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import { queryKeys } from '@/shared/constants/query-keys';
import type { PaginatedResult } from '@/shared/types/pagination';

export type ProblemStatus = 'OPEN' | 'UNDER_INVESTIGATION' | 'KNOWN_ERROR' | 'RESOLVED' | 'CLOSED';
export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type RiskLevel = Priority;
export type CommentVisibility = 'INTERNAL' | 'CLIENT';
export type AttachmentCategory = 'BEFORE' | 'AFTER' | 'DOCUMENT' | 'SIGNATURE' | 'OTHER';
export type ProblemActionStatus = 'OPEN' | 'IN_PROGRESS' | 'BLOCKED' | 'DONE' | 'CANCELED';
export type ChangeStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'SCHEDULED' | 'IMPLEMENTING' | 'REVIEW' | 'COMPLETED' | 'CANCELED';
export type ChangeType = 'STANDARD' | 'NORMAL' | 'EMERGENCY';

export interface ActorRef {
  id: string;
  name: string;
  email?: string | null;
}

export interface ProblemTimelineEntry {
  id: string;
  kind: 'HISTORY' | 'COMMENT' | 'ATTACHMENT' | 'INCIDENT' | 'ACTION' | 'RISK';
  title: string;
  description?: string | null;
  createdAt: string;
  actor?: ActorRef | null;
}

export interface ProblemComment {
  id: string;
  message: string;
  visibility: CommentVisibility;
  createdAt: string;
  updatedAt: string;
  author?: ActorRef | null;
}

export interface ProblemAttachment {
  id: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  category: AttachmentCategory;
  downloadUrl: string;
  createdAt: string;
  uploader?: ActorRef | null;
}

export interface ProblemIncident {
  id: string;
  incidentCode?: string | null;
  title: string;
  description?: string | null;
  source?: string | null;
  serviceOrderId?: string | null;
  reportedAt: string;
}

export interface ProblemActionPlan {
  id: string;
  title: string;
  description: string;
  status: ProblemActionStatus;
  dueAt?: string | null;
  completedAt?: string | null;
  createdAt: string;
  updatedAt: string;
  owner?: ActorRef | null;
}

export interface ProblemRisk {
  id: string;
  title: string;
  description: string;
  severity: Priority;
  mitigation?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  owner?: ActorRef | null;
}

export interface ProblemRecord {
  id: string;
  code: string;
  title: string;
  description: string;
  status: ProblemStatus;
  priority: Priority;
  riskLevel: Priority;
  impact?: string | null;
  rootCause?: string | null;
  workaround?: string | null;
  ownerId?: string | null;
  openedById?: string | null;
  openedAt: string;
  resolvedAt?: string | null;
  closedAt?: string | null;
  relatedServiceOrderId?: string | null;
  createdAt: string;
  updatedAt: string;
  assignedTo?: ActorRef | null;
  openedBy?: ActorRef | null;
  incidents?: ProblemIncident[];
  comments?: ProblemComment[];
  attachments?: ProblemAttachment[];
  actionPlans?: ProblemActionPlan[];
  risks?: ProblemRisk[];
  changes?: ChangeRequest[];
  timeline?: ProblemTimelineEntry[];
  incidentCount?: number;
  commentCount?: number;
  attachmentCount?: number;
  actionCount?: number;
  riskCount?: number;
}

export interface ChangeRequest {
  id: string;
  code: string;
  title: string;
  description: string;
  type: ChangeType;
  category?: ChangeType;
  status: ChangeStatus;
  riskLevel: Priority;
  impactAnalysis?: string;
  implementationPlan?: string;
  rollbackPlan?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  scheduledAt?: string;
  implementedAt?: string;
  problemId?: string;
  relatedServiceOrderId?: string;
  createdAt: string;
  updatedAt: string;
  problem?: { id: string; code: string; title: string; status: ProblemStatus; description?: string | null };
  assignedTo?: ActorRef | null;
}

export interface CreateChangeInput {
  code: string;
  title: string;
  description: string;
  category?: ChangeType;
  riskLevel?: Priority;
  impactAnalysis?: string;
  implementationPlan?: string;
  rollbackPlan?: string;
  scheduledStartAt?: string;
  scheduledEndAt?: string;
  problemId?: string;
  relatedServiceOrderId?: string;
}

export interface ProblemsFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProblemStatus | string;
  priority?: Priority | string;
  ownerId?: string;
  openedById?: string;
}

export interface ChangesFilter {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  type?: string;
}

export interface CreateProblemInput {
  code: string;
  title: string;
  description: string;
  priority?: Priority;
  impact?: string;
  rootCause?: string;
  workaround?: string;
  ownerId?: string;
  relatedServiceOrderId?: string;
}

export interface UpdateProblemInput extends Partial<CreateProblemInput> {
  id: string;
  status?: ProblemStatus;
  resolvedAt?: string;
  closedAt?: string;
}

export interface CreateCommentInput {
  message: string;
  visibility?: CommentVisibility;
}

export interface CreateIncidentInput {
  title: string;
  description?: string;
  incidentCode?: string;
  serviceOrderId?: string;
  source?: string;
}

export interface CreateActionInput {
  title: string;
  description: string;
  ownerId?: string;
  dueAt?: string;
  status?: ProblemActionStatus;
}

export interface UpdateActionInput extends Partial<CreateActionInput> {
  id: string;
  completedAt?: string;
}

export interface CreateRiskInput {
  title: string;
  description: string;
  severity?: Priority;
  mitigation?: string;
  ownerId?: string;
  status?: string;
}

export interface CreateAttachmentInput {
  file: File;
  category?: AttachmentCategory;
}

export interface ItsmMetrics {
  totalProblems: number;
  totalChanges: number;
  linkedIncidents: number;
  openActions: number;
  openRisks: number;
  meanResolutionHours: number;
}

const KEYS = {
  problems: (p: object) => ['itsm', 'problems', p] as const,
  problemById: (id: string) => ['itsm', 'problems', id] as const,
  problemComments: (id: string) => ['itsm', 'problems', id, 'comments'] as const,
  problemAttachments: (id: string) => ['itsm', 'problems', id, 'attachments'] as const,
  problemIncidents: (id: string) => ['itsm', 'problems', id, 'incidents'] as const,
  problemActions: (id: string) => ['itsm', 'problems', id, 'actions'] as const,
  problemRisks: (id: string) => ['itsm', 'problems', id, 'risks'] as const,
  problemTimeline: (id: string) => ['itsm', 'problems', id, 'timeline'] as const,
  problemsMetrics: (p: object) => ['itsm', 'metrics', p] as const,
  changes: (p: object) => ['itsm', 'changes', p] as const,
  changeById: (id: string) => ['itsm', 'changes', id] as const
};

function normalizeProblem(problem: any): ProblemRecord {
  return {
    ...problem,
    riskLevel: problem.riskLevel ?? problem.priority,
    assignedTo: problem.assignedTo ?? problem.owner ?? null,
    openedBy: problem.openedBy ?? null,
    incidents: problem.incidents ?? [],
    comments: problem.comments ?? [],
    attachments: problem.attachments ?? [],
    actionPlans: problem.actionPlans ?? problem.actions ?? [],
    risks: problem.risks ?? [],
    changes: problem.changes ?? [],
    timeline: problem.timeline ?? []
  };
}

function normalizeChange(change: any): ChangeRequest {
  return {
    ...change,
    scheduledAt: change.scheduledAt ?? change.scheduledStartAt ?? null,
    assignedTo: change.assignedTo ?? null
  };
}

export function useProblems(filter: ProblemsFilter) {
  return useQuery({
    queryKey: KEYS.problems(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<ProblemRecord>>('/itsm/problems', { params: filter });
      return {
        ...data,
        items: (data.items ?? []).map((problem) => normalizeProblem(problem))
      };
    }
  });
}

export function useProblemById(id: string) {
  return useQuery({
    queryKey: KEYS.problemById(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemRecord>(`/itsm/problems/${id}`);
      return normalizeProblem(data);
    },
    enabled: Boolean(id)
  });
}

export function useProblemComments(id: string) {
  return useQuery({
    queryKey: KEYS.problemComments(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemComment[]>(`/itsm/problems/${id}/comments`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useProblemAttachments(id: string) {
  return useQuery({
    queryKey: KEYS.problemAttachments(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemAttachment[]>(`/itsm/problems/${id}/attachments`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useProblemIncidents(id: string) {
  return useQuery({
    queryKey: KEYS.problemIncidents(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemIncident[]>(`/itsm/problems/${id}/incidents`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useProblemActions(id: string) {
  return useQuery({
    queryKey: KEYS.problemActions(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemActionPlan[]>(`/itsm/problems/${id}/actions`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useProblemRisks(id: string) {
  return useQuery({
    queryKey: KEYS.problemRisks(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemRisk[]>(`/itsm/problems/${id}/risks`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useProblemTimeline(id: string) {
  return useQuery({
    queryKey: KEYS.problemTimeline(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ProblemTimelineEntry[]>(`/itsm/problems/${id}/timeline`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useItsmMetrics(filter: { onlyOpen?: boolean } = {}) {
  return useQuery({
    queryKey: KEYS.problemsMetrics(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<ItsmMetrics>('/itsm/metrics', { params: filter });
      return data;
    }
  });
}

export function useChanges(filter: ChangesFilter) {
  return useQuery({
    queryKey: KEYS.changes(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<ChangeRequest>>('/itsm/changes', { params: filter });
      return {
        ...data,
        items: (data.items ?? []).map((change) => normalizeChange(change))
      };
    }
  });
}

export function useChangeById(id: string) {
  return useQuery({
    queryKey: KEYS.changeById(id),
    queryFn: async () => {
      const { data } = await httpClient.get<ChangeRequest>(`/itsm/changes/${id}`);
      return normalizeChange(data);
    },
    enabled: Boolean(id)
  });
}

export function useCreateProblem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateProblemInput) => {
      const { data } = await httpClient.post<ProblemRecord>('/itsm/problems', payload);
      return normalizeProblem(data);
    },
    onSuccess: (_data) => {
      void qc.invalidateQueries({ queryKey: ['itsm', 'problems'] });
      void qc.invalidateQueries({ queryKey: ['itsm', 'metrics'] });
    }
  });
}

export function useUpdateProblem() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateProblemInput) => {
      const { data } = await httpClient.patch<ProblemRecord>(`/itsm/problems/${id}`, payload);
      return normalizeProblem(data);
    },
    onSuccess: (_data, variables) => {
      void qc.invalidateQueries({ queryKey: ['itsm'] });
      void qc.invalidateQueries({ queryKey: queryKeys.itsmProblemById(variables.id) });
    }
  });
}

export function useCreateComment(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateCommentInput) => {
      const { data } = await httpClient.post<ProblemComment>(`/itsm/problems/${problemId}/comments`, payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEYS.problemComments(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemTimeline(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemById(problemId) });
    }
  });
}

export function useCreateAttachment(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, category }: CreateAttachmentInput) => {
      const formData = new FormData();
      formData.append('file', file);
      if (category) {
        formData.append('category', category);
      }

      const { data } = await httpClient.post<ProblemAttachment>(`/itsm/problems/${problemId}/attachments/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEYS.problemAttachments(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemTimeline(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemById(problemId) });
    }
  });
}

export function useCreateIncident(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateIncidentInput) => {
      const { data } = await httpClient.post<ProblemIncident>(`/itsm/problems/${problemId}/incidents`, payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEYS.problemIncidents(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemTimeline(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemById(problemId) });
    }
  });
}

export function useCreateAction(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateActionInput) => {
      const { data } = await httpClient.post<ProblemActionPlan>(`/itsm/problems/${problemId}/actions`, payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEYS.problemActions(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemTimeline(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemById(problemId) });
    }
  });
}

export function useUpdateAction(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateActionInput) => {
      const { data } = await httpClient.patch<ProblemActionPlan>(`/itsm/problems/${problemId}/actions/${id}`, payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEYS.problemActions(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemTimeline(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemById(problemId) });
    }
  });
}

export function useCreateRisk(problemId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateRiskInput) => {
      const { data } = await httpClient.post<ProblemRisk>(`/itsm/problems/${problemId}/risks`, payload);
      return data;
    },
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: KEYS.problemRisks(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemTimeline(problemId) });
      await qc.invalidateQueries({ queryKey: KEYS.problemById(problemId) });
    }
  });
}

export function useCreateChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateChangeInput) => {
      const { data } = await httpClient.post<ChangeRequest>('/itsm/changes', payload);
      return normalizeChange(data);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['itsm', 'changes'] })
  });
}

export function useUpdateChange() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: Partial<CreateChangeInput> & { id: string; status?: ChangeStatus }) => {
      const { data } = await httpClient.patch<ChangeRequest>(`/itsm/changes/${id}`, payload);
      return normalizeChange(data);
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: ['itsm'] })
  });
}
