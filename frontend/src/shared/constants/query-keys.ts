export const queryKeys = {
  authMe: ['auth', 'me'] as const,
  dashboardOverview: (params: object) => ['dashboard', 'overview', params] as const,
  dashboardExecutive: (params: object) => ['dashboard', 'executive', params] as const,
  reportsDashboard: (params: object) => ['reports', 'dashboard', params] as const,
  reportsTechnicianEfficiency: (technicianId: string, params: object) =>
    ['reports', 'technician-efficiency', technicianId, params] as const,
  serviceOrders: (params: object) => ['service-orders', params] as const,
  serviceOrderById: (id: string) => ['service-orders', id] as const,
  clients: (params: object) => ['clients', params] as const,
  clientById: (id: string) => ['clients', id] as const,
  users: (params: object) => ['users', params] as const,
  userById: (id: string) => ['users', id] as const,
  notifications: (params: object) => ['notifications', params] as const,
  notificationsSummary: (params: object) => ['notifications', 'summary', params] as const,
  notificationsUnreadCount: (params: object) => ['notifications', 'unread-count', params] as const,
  notificationDetail: (id: string) => ['notifications', id] as const,
  notificationPreferences: ['notifications', 'preferences'] as const,
  auditLogs: (params: object) => ['audit-logs', params] as const,
  auditLogSummary: (params: object) => ['audit-logs', 'summary', params] as const,
  auditLogDetail: (id: string) => ['audit-logs', id] as const,
  settingsOverview: ['settings', 'overview'] as const,
  settingsReferenceData: (params: object) => ['settings', 'reference-data', params] as const,
  settingsReferenceDataTypes: ['settings', 'reference-data-types'] as const,
  settingsAccessControl: ['settings', 'access-control'] as const,
  settingsIntegrations: ['settings', 'integrations'] as const,
  invoices: (params: object) => ['invoices', params] as const,
  invoiceById: (id: string) => ['invoices', id] as const,
  assets: (params: object) => ['assets', params] as const,
  assetById: (id: string) => ['assets', id] as const,
  suppliers: (params: object) => ['suppliers', params] as const,
  supplierById: (id: string) => ['suppliers', id] as const,
  suppliersSummary: (params: object) => ['suppliers', 'summary', params] as const,
  itsmProblems: (params: object) => ['itsm', 'problems', params] as const,
  itsmProblemById: (id: string) => ['itsm', 'problems', id] as const,
  itsmChanges: (params: object) => ['itsm', 'changes', params] as const,
  itsmChangeById: (id: string) => ['itsm', 'changes', id] as const,
  knowledgeBase: (params: object) => ['knowledge-base', params] as const,
  knowledgeArticleById: (id: string) => ['knowledge-base', id] as const,

  // NFS-e
  nfseList: (params: object) => ['nfse', params] as const,
  nfseDetail: (id: string) => ['nfse', id] as const,

  // Contracts / Billing
  contracts: (params: object) => ['contracts', params] as const,
  contractById: (id: string) => ['contracts', id] as const,

  // Reliability
  reliabilityDashboard: (params: object) => ['reliability', 'dashboard', params] as const,
  rcaList: (params: object) => ['reliability', 'rca', params] as const,
  rcaById: (id: string) => ['reliability', 'rca', id] as const,

  // Schedules
  schedules: (params: object) => ['schedules', params] as const,
  scheduleById: (id: string) => ['schedules', id] as const,

  // Webhooks
  webhooks: (params: object) => ['webhooks', params] as const,
  webhookById: (id: string) => ['webhooks', id] as const,

  // Dispatch
  dispatch: (params: object) => ['dispatch', params] as const,
  dispatchById: (id: string) => ['dispatch', id] as const,

  // Operations Tools
  operationsTriage: (params: object) => ['operations-tools', 'triage', params] as const,
  operationsChecklists: (params: object) => ['operations-tools', 'checklists', params] as const,
  operationsWorkload: (params: object) => ['operations-tools', 'workload', params] as const,
  operationsSlaPlans: (params: object) => ['operations-tools', 'sla-plans', params] as const,
};
