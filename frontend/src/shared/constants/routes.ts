export const appRoutes = {
  login: '/login',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  dashboard: '/',
  serviceOrders: '/service-orders',
  serviceOrderNew: '/service-orders/new',
  serviceOrderEdit: '/service-orders/:id/edit',
  serviceOrderPrint: '/service-orders/:id/print',
  clients: '/clients',
  clientNew: '/clients/new',
  clientEdit: '/clients/:id/edit',
  users: '/users',
  schedules: '/schedules',
  reports: '/reports',
  notifications: '/notifications',
  audit: '/audit',
  settings: '/settings',
  profile: '/profile',
  // Invoices
  invoices: '/invoices',
  invoiceNew: '/invoices/new',
  invoicePrint: '/invoices/:id/print',
  // Assets
  assets: '/assets',
  assetNew: '/assets/new',
  assetEdit: '/assets/:id/edit',
  // Suppliers
  suppliers: '/suppliers',
  supplierNew: '/suppliers/new',
  supplierEdit: '/suppliers/:id/edit',
  // ITSM
  itsmProblems: '/itsm/problems',
  itsmProblemNew: '/itsm/problems/new',
  itsmChanges: '/itsm/changes',
  itsmChangeNew: '/itsm/changes/new',
  // Knowledge Base
  knowledgeBase: '/knowledge-base',
  knowledgeBaseNew: '/knowledge-base/new',
  // NFS-e
  nfseList: '/nfse',
  nfseDetail: '/nfse/:nfseId',
  nfseEmissao: '/nfse/emitir/:serviceOrderId/:invoiceId',
  // Contracts / Billing
  contracts: '/contracts',
  contractNew: '/contracts/new',
  contractDetail: '/contracts/:id',
  contractEdit: '/contracts/:id/edit',
  // Users
  userNew: '/users/new',
  userDetail: '/users/:id',
  userEdit: '/users/:id/edit',
  // Reliability & RCA
  reliability: '/reliability',
  rcaList: '/reliability/rca',
  rcaCreate: '/reliability/rca/new',
  rcaDetail: '/reliability/rca/:id',
  // Webhooks
  webhooks: '/webhooks',
  webhookNew: '/webhooks/new',
  webhookDetail: '/webhooks/:id',
  // Dispatch
  dispatch: '/dispatch',
  dispatchDetail: '/dispatch/:id',
  // Operations Tools
  operationsTools: '/operations-tools',
} as const;
