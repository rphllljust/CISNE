export interface DashboardCards {
  totalOpen: number;
  totalInProgress: number;
  totalCompleted: number;
  totalCanceled: number;
  totalOverdue: number;
  avgStartMinutes: number;
  avgCompletionMinutes: number;
  slaComplied: number;
  slaViolated: number;
}

export interface DashboardOverview {
  cards: DashboardCards;
  charts: {
    byStatus: Array<{ status: string; total: number }>;
    byTechnician: Array<{ technicianId: string | null; technicianName: string; total: number }>;
    byClient: Array<{ clientId: string; clientName: string; total: number }>;
  };
}

export interface ExecutiveDashboardPeriod {
  startDate: string;
  endDate: string;
  label: string;
}

export interface ExecutiveDashboardSummary {
  revenue: number;
  costs: number;
  profit: number;
  marginPercent: number;
  serviceOrders: {
    total: number;
    open: number;
    inProgress: number;
    completed: number;
    canceled: number;
    overdue: number;
    unassigned: number;
  };
  billing: {
    invoiceCount: number;
    invoicesCanceled: number;
    activeContracts: number;
    expiringContracts30d: number;
    totalNfse: number;
    pendingNfse: number;
  };
  fleet: {
    total: number;
    available: number;
    inService: number;
    maintenance: number;
    blocked: number;
    awaitingDocuments: number;
  };
  contracts: {
    draft: number;
    active: number;
    suspended: number;
    expired: number;
    canceled: number;
  };
}

export interface ExecutiveDashboardFinancialPoint {
  period: string;
  revenue: number;
  costs: number;
  profit: number;
}

export interface ExecutiveDashboardNamedPoint {
  status: string;
  total: number;
}

export interface ExecutiveDashboardTopClient {
  clientId: string;
  clientName: string;
  revenue: number;
  invoices: number;
}

export interface ExecutiveDashboardTopTechnician {
  technicianId: string | null;
  technicianName: string;
  total: number;
}

export interface ExecutiveDashboardServiceOrder {
  id: string;
  orderNumber: number;
  title: string;
  priority: string;
  status: string;
  clientName: string;
  technicianName: string | null;
  openedAt: string;
  slaDueAt: string | null;
}

export interface ExecutiveDashboardInvoice {
  id: string;
  invoiceNumber: number;
  status: string;
  clientName: string;
  issueDate: string;
  netAmount: number;
}

export interface ExecutiveDashboardAlert {
  level: 'danger' | 'warning' | 'info';
  title: string;
  description: string;
}

export interface ExecutiveDashboard {
  period: ExecutiveDashboardPeriod;
  summary: ExecutiveDashboardSummary;
  charts: {
    financialEvolution: ExecutiveDashboardFinancialPoint[];
    serviceOrdersByStatus: ExecutiveDashboardNamedPoint[];
    vehicleStatus: ExecutiveDashboardNamedPoint[];
    contractStatus: ExecutiveDashboardNamedPoint[];
    nfseStatus: ExecutiveDashboardNamedPoint[];
    costsByType: Record<string, number>;
    topClients: ExecutiveDashboardTopClient[];
    topTechnicians: ExecutiveDashboardTopTechnician[];
  };
  recent: {
    serviceOrders: ExecutiveDashboardServiceOrder[];
    invoices: ExecutiveDashboardInvoice[];
    alerts: ExecutiveDashboardAlert[];
  };
}
