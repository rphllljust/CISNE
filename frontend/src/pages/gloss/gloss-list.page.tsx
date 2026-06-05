import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Search,
  Filter,
  TrendingDown,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import {
  PageHeader,
  Breadcrumbs,
  Button,
  Input,
  Select,
  Card,
  StatusBadge,
  Table,
  EmptyState,
  Skeleton,
  Alert,
} from '@/shared/ui';
import { apiClient } from '@/shared/lib/api-client';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import './gloss.css';

interface Gloss {
  id: string;
  measurementId: string | null;
  serviceOrderId: string | null;
  valorCobrado: number;
  valorAprovado: number;
  motivo: string;
  status: 'PENDENTE' | 'APROVADA';
  dataCriacao: string;
  dataAprovacao: string | null;
}

const statusConfig = {
  PENDENTE: { label: 'Pendente', color: 'orange' as const },
  APROVADA: { label: 'Aprovada', color: 'green' as const },
};

export function GlossListPage() {
  const navigate = useNavigate();
  const [gloss, setGloss] = useState<Gloss[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    loadGloss();
  }, []);

  const loadGloss = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/gloss');
      setGloss(response.data || []);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setGloss([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredGloss = gloss.filter((g) => {
    const matchesSearch = g.motivo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || g.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalGloss = filteredGloss.reduce(
    (sum, g) => sum + (Number(g.valorCobrado) - Number(g.valorAprovado)),
    0
  );

  const handleDetail = (id: string) => {
    navigate(`/gloss/${id}`);
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  return (
    <div className="gloss-page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Glosas', current: true },
        ]}
      />

      <PageHeader
        title="Gestão de Glosas"
        description="Acompanhe as rejeições parciais de medições"
      />

      {error && <Alert variant="error">{error}</Alert>}

      <div className="gloss-summary">
        <Card className="summary-card">
          <div className="summary-content">
            <div className="summary-icon">
              <TrendingDown size={24} />
            </div>
            <div className="summary-info">
              <span className="label">Total em Glosas</span>
              <span className="value">{formatCurrency(totalGloss)}</span>
              <span className="subtitle">{filteredGloss.length} registros</span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="gloss-filters">
        <div className="filter-row">
          <Input
            placeholder="Buscar por motivo..."
            icon={Search}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="filter-input"
          />
          <Select
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: '', label: 'Todos os status' },
              ...Object.entries(statusConfig).map(([value, { label }]) => ({
                value,
                label,
              })),
            ]}
          />
        </div>
      </Card>

      {loading ? (
        <Card>
          <Skeleton count={5} height={60} />
        </Card>
      ) : filteredGloss.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Nenhuma glosa encontrada"
          description="Não há glosas registradas no momento"
        />
      ) : (
        <Card className="gloss-table">
          <Table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Motivo</th>
                <th className="text-right">Valor Cobrado</th>
                <th className="text-right">Valor Aprovado</th>
                <th className="text-right">Diferença</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredGloss.map((g) => {
                const config = statusConfig[g.status];
                const difference = Number(g.valorCobrado) - Number(g.valorAprovado);

                return (
                  <tr key={g.id}>
                    <td className="text-sm">
                      {formatDate(g.dataCriacao)}
                    </td>
                    <td className="font-medium text-sm">{g.motivo}</td>
                    <td className="text-right font-mono">
                      {formatCurrency(Number(g.valorCobrado))}
                    </td>
                    <td className="text-right font-mono">
                      {formatCurrency(Number(g.valorAprovado))}
                    </td>
                    <td className="text-right font-mono font-bold text-red-600">
                      {formatCurrency(difference)}
                    </td>
                    <td>
                      <StatusBadge
                        status={config.label}
                        variant={config.color}
                      />
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          className="action-btn"
                          onClick={() => handleDetail(g.id)}
                          title="Ver detalhes"
                        >
                          {g.status === 'PENDENTE' ? (
                            <Clock size={16} />
                          ) : (
                            <CheckCircle2 size={16} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
