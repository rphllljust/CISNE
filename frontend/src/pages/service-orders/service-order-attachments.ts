import type {
  ServiceOrderAttachmentCategory,
  ServiceOrderAttachmentInput,
  UploadedServiceOrderAttachment
} from '@/features/service-orders/api/service-orders.api';

export type AttachmentDraftStatus = 'pending' | 'uploading' | 'uploaded' | 'error';

export interface AttachmentDraft extends Partial<UploadedServiceOrderAttachment> {
  id: string;
  status: AttachmentDraftStatus;
  error?: string;
  sourceFile?: File;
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

export function createAttachmentDraft(file: File): AttachmentDraft {
  return {
    id: typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    sourceFile: file,
    fileName: file.name,
    originalFileName: file.name,
    mimeType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
    category: 'DOCUMENT',
    status: 'pending'
  };
}

export function markAttachmentUploading(draft: AttachmentDraft): AttachmentDraft {
  return {
    ...draft,
    status: 'uploading',
    error: undefined
  };
}

export function markAttachmentUploaded(
  draft: AttachmentDraft,
  uploaded: UploadedServiceOrderAttachment
): AttachmentDraft {
  return {
    ...draft,
    ...uploaded,
    status: 'uploaded',
    error: undefined,
    sourceFile: undefined
  };
}

export function markAttachmentError(draft: AttachmentDraft, error: string): AttachmentDraft {
  return {
    ...draft,
    status: 'error',
    error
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
  return attachments
    .filter((attachment): attachment is AttachmentDraft & UploadedServiceOrderAttachment => attachment.status === 'uploaded')
    .map(({ id, status, error, sourceFile, downloadUrl, ...attachment }) => attachment);
}
