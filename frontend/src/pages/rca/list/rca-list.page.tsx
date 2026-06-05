import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert,
  Breadcrumbs,
  Button,
  DataTable,
  FilterBar,
  Input,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';

import '../../pages.css';

type RCAStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'VERIFIED';
type RCAMethod = 'FIVE_WHYS' | 'ISHIKAWA' | 'FAULT_TREE';

interface RCAListItem {
  id: string;
  failureHistoryId: string;
  method: RCAMethod;
  status: RCAStatus;
  rootCause: string;
  initiatedBy: string;
  initiatedAt: string;
  completedAt?: string;
}

const statusLabels: Record<RCAStatus, string> = {
  OPEN: 'Aberta',
  IN_PROGRESS: 'Em Progresso',
  COMPLETED: 'Concluída',
  VERIFIED: 'Verificada'
};

const statusTones: Record<RCAStatus, 'info' | 'warning' | 'success' | 'danger'> = {
  OPEN: 'info',
  IN_PROGRESS: 'warning',
  COMPLETED: 'success',
  VERIFIED: 'success'
};

const methodLabels: Record<RCAMethod, string> = {
  FIVE_WHYS: '5 Porquês',
  ISHIKAWA: 'Ishikawa',
  FAULT_TREE: 'Árvore de Falhas'
};

/**
 * Página de listagem de RCA (Root Cause Analysis)
 */
export function RCAListPage(): React.JSX.Element {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [page, setPage] = useState(1);

  const filter = useMemo(
    () => ({
      page,
      limit: 20,
      search: search || undefined,
      status: status || undefined,
      method: method || undefined
    }),
    [page, search, status, method]
  );

  // Dados mock
  const mockRCAs: RCAListItem[] = [
    {
      id: 'rca-1',
      failureHistoryId: 'failure-1',
      method: 'FIVE_WHYS',
      status: 'COMPLETED',
      rootCause: 'Óleo vencido no compressor',
      initiatedBy: 'João Silva',
      initiatedAt: '2026-06-01T10:30:00Z',
      completedAt: '2026-06-02T14:00:00Z'
    },
    {
      id: 'rca-2',
      failureHistoryId: 'failure-2',
      method: 'ISHIKAWA',
      status: 'IN_PROGRESS',
      rootCause: 'Análise em andamento...',
      initiatedBy: 'Maria Santos',
      initiatedAt: '2026-06-03T09:15:00Z'
    },
    {
      id: 'rca-3',
      failureHistoryId: 'failure-3',
      method: 'FIVE_WHYS',
      status: 'OPEN',
      rootCause: 'Pendente análise',
      initiatedBy: 'Carlos Oliveira',
      initiatedAt: '2026-06-04T11:00:00Z'
    }
  ];

  const rows = mockRCAs;
  const totalPages = Math.ceil(rows.length / 20);

  const handleClear = () => {
    setSearch('');
    setStatus('');
    setMethod('');
    setPage(1);
  };

  const columns = [
    {
      header: 'ID',
      cell: (row: RCAListItem) => (
        <Link to={`${appRoutes.rcaDetail.replace(':id', row.id)}`} style={{ color: '#3b82f6', textDecoration: 'none' }}>
          {row.id.substring(0, 8)}...
        </Link>
      )
    },
    {
      header: 'Método',
      cell: (row: RCAListItem) => methodLabels[row.method]
    },
    {
      header: 'Status',
      cell: (row: RCAListItem) => (
        <StatusBadge status={statusLabels[row.status]} tone={statusTones[row.status]} />
      )
    },
    {
      header: 'Causa Raiz',
      cell: (row: RCAListItem) => (
        <span title={row.rootCause}>{row.rootCause.substring(0, 50)}...</span>
      )
    },
    {
      header: 'Iniciado Por',
      cell: (row: RCAListItem) => row.initiatedBy
    },
    {
      header: 'Data de Abertura',
      cell: (row: RCAListItem) => formatDateTime(new Date(row.initiatedAt))
    },
    {
      header: 'Ações',
      cell: (row: RCAListItem) => (
        <Link to={`${appRoutes.rcaDetail.replace(':id', row.id)}`}>
          <Button size="sm" variant="secondary">
            Ver
          </Button>
        </Link>
      )
    }
  ];

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Análise de Falhas"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'RCA' }
            ]}
          />
        }
        title="Root Cause Analysis (RCA)"
        subtitle="Gerenciamento de análises de causa raiz e ações preventivas"
        actions={
          <div style={{ display: 'flex', gap: '8px' }}>
            <Link to={appRoutes.rcaCreate}>
              <Button>+ Nova RCA</Button>
            </Link>
          </div>
        }
      />

      <div
        style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '8px',
          padding: '16px'
        }}
      >
        <FilterBar>
          <Input
            type="text"
            placeholder="Buscar por ID, causa raiz..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            placeholder="Todos os Status"
          >
            <option value="">Todos os Status</option>
            <option value="OPEN">Aberta</option>
            <option value="IN_PROGRESS">Em Progresso</option>
            <option value="COMPLETED">Concluída</option>
            <option value="VERIFIED">Verificada</option>
          </Select>
          <Select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            placeholder="Todos os Métodos"
          >
            <option value="">Todos os Métodos</option>
            <option value="FIVE_WHYS">5 Porquês</option>
            <option value="ISHIKAWA">Ishikawa</option>
            <option value="FAULT_TREE">Árvore de Falhas</option>
          </Select>
          <Button variant="secondary" onClick={handleClear}>
            Limpar
          </Button>
        </FilterBar>
      </div>

      {rows.length === 0 ? (
        <Alert
          variant="info"
          title="Nenhuma RCA encontrada"
          message="Não há análises de causa raiz registradas. Crie uma nova para começar."
        />
      ) : (
        <>
          <DataTable columns={columns} rows={rows} />
          {totalPages > 1 && (
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </section>
  );
}
