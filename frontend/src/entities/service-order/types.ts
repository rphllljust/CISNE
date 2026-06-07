export type ServiceOrderStatus =
  | 'OPEN'
  | 'UNDER_ANALYSIS'
  | 'WAITING_APPROVAL'
  | 'SCHEDULED'
  | 'IN_TRANSIT'
  | 'IN_PROGRESS'
  | 'PAUSED'
  | 'WAITING_PARTS'
  | 'WAITING_CUSTOMER'
  | 'COMPLETED'
  | 'CANCELED'
  | 'REOPENED';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export interface ServiceOrderStatusHistoryItem {
  id: string;
  fromStatus: ServiceOrderStatus | null;
  toStatus: ServiceOrderStatus;
  reason: string | null;
  changedById: string;
  changedAt: string;
}

export interface ServiceOrderClientSnapshot {
  id: string;
  name: string;
  taxId: string;
  email: string | null;
  phone: string | null;
  mobile: string | null;
  contactName: string | null;
  city: string | null;
  state: string | null;
}

export interface ServiceOrderServiceTypeSnapshot {
  id: string;
  code: string;
  name: string;
  categoryId: string;
  categoryCode: string;
  categoryName: string;
  subcategory: string | null;
}

export interface ServiceOrderAddressSnapshot {
  id: string;
  label: string | null;
  street: string;
  number: string;
  complement: string | null;
  district: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export interface ServiceOrderTeamSnapshot {
  id: string;
  code: string;
  name: string;
  region: string | null;
}

export interface ServiceOrderTechnicianSnapshot {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  jobTitle: string | null;
}

export interface ServiceOrderAttachmentSnapshot {
  id: string;
  fileName: string;
  originalFileName: string;
  mimeType: string;
  sizeBytes: number;
  category: string;
  storagePath: string;
  checksum: string | null;
  downloadUrl: string;
  createdAt: string;
}

export interface ServiceOrderCommentSnapshot {
  id: string;
  message: string;
  visibility: string;
  authorId: string;
  createdAt: string;
}

export interface ServiceOrderDynamicFieldValue {
  fieldKey: string;
  value: unknown;
}

export interface ServiceOrder {
  id: string;
  orderNumber: number;
  clientId: string;
  serviceTypeId: string;
  title: string;
  description: string;
  priority: Priority;
  estimatedValue: string | null;
  costValue: string | null;
  status: ServiceOrderStatus;
  openedAt: string;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  slaDueAt: string | null;
  slaBreached: boolean;
  internalNotes: string | null;
  customerNotes: string | null;
  assignedTechnicianId: string | null;
  assignedTeamId: string | null;
  client?: ServiceOrderClientSnapshot | null;
  serviceType?: ServiceOrderServiceTypeSnapshot | null;
  locationAddress?: ServiceOrderAddressSnapshot | null;
  assignedTeam?: ServiceOrderTeamSnapshot | null;
  assignedTechnician?: ServiceOrderTechnicianSnapshot | null;
  attachments: ServiceOrderAttachmentSnapshot[];
  comments: ServiceOrderCommentSnapshot[];
  dynamicFields: ServiceOrderDynamicFieldValue[];
  statusHistory: ServiceOrderStatusHistoryItem[];
}


