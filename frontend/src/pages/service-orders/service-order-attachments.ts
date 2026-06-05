import type { ServiceOrderAttachmentCategory, ServiceOrderAttachmentInput } from '@/features/service-orders/api/service-orders.api';

export interface AttachmentDraft extends ServiceOrderAttachmentInput {
  id: string;
}

export const attachmentCategoryOptions: Array<{
  value: ServiceOrderAttachmentCategory;
  label: string;
}> = [
  { value: 'DOCUMENT', label: 'Documento' },
  { value: 'BEFORE', label: 'Antes' },
  { value: 'AFTER', label: 'Depois' },
  { value: 'SIGNATURE', label: 'Assinatura' },
  { value: 'OTHER', label: 'Outro' }
];

function createStoragePath(fileName: string): string {
  const safeName = fileName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-');

  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}`;
  return `service-orders/${unique}-${safeName}`;
}

export function createAttachmentDraft(file: File): AttachmentDraft {
  return {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    fileName: file.name,
    originalFileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    storagePath: createStoragePath(file.name),
    category: 'DOCUMENT'
  };
}

export function formatAttachmentSize(sizeBytes: number): string {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return '0 KB';
  }

  const kilobytes = sizeBytes / 1024;
  if (kilobytes < 1024) {
    return `${Math.round(kilobytes)} KB`;
  }

  return `${(kilobytes / 1024).toFixed(1)} MB`;
}

export function attachmentDraftsToPayload(attachments: AttachmentDraft[]): ServiceOrderAttachmentInput[] {
  return attachments.map(({ id, ...attachment }) => attachment);
}
