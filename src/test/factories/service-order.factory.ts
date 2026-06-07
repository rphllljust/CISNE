import { Priority, ServiceOrderStatus } from '@prisma/client';

interface ServiceOrderFactoryOptions {
  id?: string;
  orderNumber?: number;
  status?: ServiceOrderStatus;
  priority?: Priority;
  clientId?: string;
  serviceTypeId?: string;
  contractId?: string;
  createdById?: string;
  title?: string;
  description?: string;
  estimatedValue?: number;
  completedAt?: Date | null;
  reopenedCount?: number;
  validatedAt?: Date | null;
  validatedById?: string | null;
  actualStartTime?: Date | null;
  actualEndTime?: Date | null;
  costValue?: number | null;
}

let orderCounter = 1000;

export function makeServiceOrder(overrides?: ServiceOrderFactoryOptions) {
  const randomId = Math.random().toString(36).substring(7);
  orderCounter++;

  return {
    id: `so-${randomId}`,
    orderNumber: overrides?.orderNumber || orderCounter,
    clientId: overrides?.clientId || 'client-id',
    serviceTypeId: overrides?.serviceTypeId || 'service-type-id',
    contractId: overrides?.contractId || null,
    slaId: null,
    assignedTeamId: null,
    assignedTechnicianId: null,
    locationAddressId: null,
    title: overrides?.title || 'Test Service Order',
    description: overrides?.description || 'Test description',
    priority: overrides?.priority || Priority.MEDIUM,
    status: overrides?.status || ServiceOrderStatus.OPEN,
    openedAt: new Date(),
    scheduledStartAt: null,
    scheduledEndAt: null,
    startedAt: null,
    completedAt: null,
    canceledAt: null,
    windowStart: null,
    windowEnd: null,
    internalNotes: null,
    customerNotes: null,
    cancellationReason: null,
    slaDueAt: null,
    slaBreached: false,
    reopenedCount: 0,
    estimatedValue: overrides?.estimatedValue || 1000,
    costValue: null,
    autoCreated: false,
    sourceExtractionId: null,
    budgetRequiresApproval: false,
    budgetApprovalStatus: null,
    budgetApprovedById: null,
    budgetApprovedAt: null,
    budgetRejectionReason: null,
    validatedAt: null,
    validatedById: null,
    actualStartTime: null,
    actualEndTime: null,
    rejectedAt: null,
    rejectedById: null,
    rejectionReason: null,
    createdById: overrides?.createdById || 'user-id',
    updatedById: null,
    deletedAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function makeServiceOrderCompleted(overrides?: ServiceOrderFactoryOptions) {
  const now = new Date();
  return makeServiceOrder({
    status: ServiceOrderStatus.COMPLETED,
    completedAt: now,
    validatedAt: now,
    validatedById: 'validator-id',
    actualStartTime: new Date(now.getTime() - 3600000),
    actualEndTime: now,
    costValue: 1000,
    ...overrides
  });
}

export function makeServiceOrderReopened(overrides?: ServiceOrderFactoryOptions) {
  return makeServiceOrder({
    status: ServiceOrderStatus.REOPENED,
    reopenedCount: 1,
    completedAt: new Date(),
    ...overrides
  });
}
