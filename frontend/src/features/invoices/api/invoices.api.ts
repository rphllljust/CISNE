import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { httpClient } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/pagination';

export type InvoiceStatus = 'DRAFT' | 'ISSUED' | 'CANCELED';

export interface Invoice {
  id: string;
  invoiceNumber: number;
  displayNumber: string;
  series: string;
  status: InvoiceStatus;
  serviceOrderId: string;
  clientId: string;
  contractId: string | null;
  issueDate: string;
  dueDate: string | null;
  description: string | null;
  grossAmount: number;
  discountAmount: number;
  taxAmount: number;
  netAmount: number;
  externalReference: string | null;
  canceledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  serviceOrder?: {
    id: string;
    orderNumber: number;
    title: string;
    status: string;
    completedAt: string | null;
  } | null;
  client?: {
    id: string;
    name: string;
    taxId: string;
    email?: string | null;
  } | null;
  contract?: {
    id: string;
    code: string;
    title: string;
    status: string;
  } | null;
  nfse?: {
    id: string;
    numero: number | null;
    serie: string;
    statusNfse: string;
    xmlAssinado: string | null;
    urlNfse: string | null;
  } | null;
  attachments?: InvoiceAttachment[];
  attachmentCount?: number;
  documents?: {
    pdfUrl: string;
    xmlUrl: string;
  } | null;
}

export interface InvoiceAttachment {
  id: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  storagePath: string;
  category: string;
  checksum: string | null;
  downloadUrl: string;
  createdAt: string;
}

export interface InvoicesFilter {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  financialStatus?: string;
  clientSearch?: string;
  taxIdSearch?: string;
  orderSearch?: string;
  series?: string;
  documentType?: string;
  issuedFrom?: string;
  issuedTo?: string;
  minAmount?: string;
  maxAmount?: string;
}

export interface InvoiceSummary {
  period: {
    startDate: string | null;
    endDate: string | null;
  };
  totals: {
    total: number;
    draft: number;
    issued: number;
    canceled: number;
    open: number;
    gross: number;
    discount: number;
    tax: number;
    net: number;
  };
  recentInvoices: Invoice[];
  topClients: Array<{
    clientId: string;
    clientName: string;
    total: number;
    netAmount: number;
  }>;
}

export interface InvoiceReports {
  summary: InvoiceSummary;
  topServiceOrders: Array<{
    serviceOrderId: string;
    orderNumber: number | null;
    title: string;
    total: number;
    netAmount: number;
  }>;
  monthlySeries: Array<{
    month: string;
    total: number;
    gross: number;
    discount: number;
    tax: number;
    net: number;
  }>;
}

export interface EmitInvoiceInput {
  serviceOrderId: string;
  issueDate?: string;
  dueDate?: string;
  description?: string;
  grossAmount?: number;
  discountAmount?: number;
  taxAmount?: number;
  series?: string;
  externalReference?: string;
}

export interface CancelInvoiceInput {
  reason: string;
}

export interface UploadInvoiceAttachmentInput {
  file: File;
  category?: string;
}

export interface SendInvoiceEmailInput {
  to?: string;
  subject?: string;
  message?: string;
  includePdf?: boolean;
  includeXml?: boolean;
}

const KEYS = {
  list: (p: object) => ['invoices', p] as const,
  detail: (id: string) => ['invoices', id] as const,
  summary: (p: object) => ['invoices', 'summary', p] as const,
  reports: (p: object) => ['invoices', 'reports', p] as const,
  attachments: (id: string) => ['invoices', id, 'attachments'] as const
};

export function useInvoices(filter: InvoicesFilter) {
  return useQuery({
    queryKey: KEYS.list(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<PaginatedResult<Invoice>>('/invoices', { params: filter });
      return data;
    }
  });
}

export function useInvoiceSummary(filter: InvoicesFilter) {
  return useQuery({
    queryKey: KEYS.summary(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<InvoiceSummary>('/invoices/summary', { params: filter });
      return data;
    }
  });
}

export function useInvoiceReports(filter: InvoicesFilter) {
  return useQuery({
    queryKey: KEYS.reports(filter),
    queryFn: async () => {
      const { data } = await httpClient.get<InvoiceReports>('/invoices/reports', { params: filter });
      return data;
    }
  });
}

export function useInvoiceById(id: string) {
  return useQuery({
    queryKey: KEYS.detail(id),
    queryFn: async () => {
      const { data } = await httpClient.get<Invoice>(`/invoices/${id}`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useEmitInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: EmitInvoiceInput) => {
      const { data } = await httpClient.post<Invoice>('/invoices/emit', payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['invoices'] });
    }
  });
}

export function useCancelInvoice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...payload }: CancelInvoiceInput & { id: string }) => {
      const { data } = await httpClient.post<Invoice>(`/invoices/${id}/cancel`, payload);
      return data;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['invoices'] });
    }
  });
}

export function useInvoiceAttachments(id: string) {
  return useQuery({
    queryKey: KEYS.attachments(id),
    queryFn: async () => {
      const { data } = await httpClient.get<{ items: InvoiceAttachment[] }>(`/invoices/${id}/attachments`);
      return data;
    },
    enabled: Boolean(id)
  });
}

export function useUploadInvoiceAttachment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, file, category }: UploadInvoiceAttachmentInput & { id: string }) => {
      const formData = new FormData();
      formData.append('file', file);
      if (category) {
        formData.append('category', category);
      }

      const { data } = await httpClient.post<InvoiceAttachment>(`/invoices/${id}/attachments/upload`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      return data;
    },
    onSuccess: (_, variables) => {
      void qc.invalidateQueries({ queryKey: ['invoices'] });
      void qc.invalidateQueries({ queryKey: KEYS.detail(variables.id) });
      void qc.invalidateQueries({ queryKey: KEYS.attachments(variables.id) });
    }
  });
}

export function useSendInvoiceEmail() {
  return useMutation({
    mutationFn: async ({ id, ...payload }: SendInvoiceEmailInput & { id: string }) => {
      const { data } = await httpClient.post<{ success: boolean; to: string; subject: string; attachmentCount: number }>(
        `/invoices/${id}/email`,
        payload
      );
      return data;
    }
  });
}

export async function downloadInvoicePdf(id: string): Promise<void> {
  const { data } = await httpClient.get<Blob>(`/invoices/${id}/pdf`, {
    responseType: 'blob'
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invoice-${id}.pdf`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadInvoiceXml(id: string): Promise<void> {
  const { data } = await httpClient.get<Blob>(`/invoices/${id}/xml`, {
    responseType: 'blob'
  });
  const url = URL.createObjectURL(data);
  const link = document.createElement('a');
  link.href = url;
  link.download = `invoice-${id}.xml`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
