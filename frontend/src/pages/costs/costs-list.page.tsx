import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Trash2,
  Eye,
  Edit2,
  AlertCircle,
  Filter,
  TrendingUp,
} from 'lucide-react';
import {
  PageHeader,
  Breadcrumbs,
  Button,
  Input,
  Select,
  Card,
  Table,
  EmptyState,
  Skeleton,
  Alert,
  Dialog,
} from '@/shared/ui';
import { apiClient } from '@/shared/lib/api-client';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import './costs.css';

interface Cost {
  id: string;
  serviceOrderId: string | null;
  contractId: string | null;
  vehicleId: string | null;
  driverId: string | null;
  tipo: 'ABASTECIMENTO' | 'MANUTENCAO' | 'MOTORISTA' | 'EQUIPAMENTO' | 'OUTRO';
  descricao: string;
  valor: number;
  dataCusto: string;
  metadadosJson: Record<string, any> | null;
}

const costTypeConfig = {
  ABASTECIMENTO: { label: 'Abastecimento', color: '#FF6B6B' },
  MANUTENCAO: { label: 'Manutenção', color: '#4ECDC4' },
  MOTORISTA: { label: 'Motorista', color: '#45B7D1' },
  EQUIPAMENTO: { label: 'Equipamento', color: '#FFA502' },
  OUTRO: { label: 'Outro', color: '#95E1D3' },
};

export function CostsListPage() {
  const navigate = useNavigate();
  const [costs, setCosts] = useState<Cost[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedCost, setSelectedCost] = useState<Cost | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadCosts();
  }, []);

  const loadCosts = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/costs');
      setCosts(response.data || []);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setCosts([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredCosts = costs.filter((c) => {
    const matchesSearch = c.descricao.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = !typeFilter || c.tipo === typeFilter;
    return matchesSearch && matchesType;
  });

  const totalCosts = filteredCosts.reduce((sum, c) => sum + Number(c.valor), 0);

  const handleDelete = async () => {
    if (!selectedCost) return;

    try {
      setDeleting(true);
      await apiClient.delete(`/costs/${selectedCost.id}`);
      await loadCosts();
      setShowDeleteDialog(false);
      setSelectedCost(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleCreate = () => {
    navigate('/costs/create');
  };

  const handleEdit = (id: string) => {
    navigate(`/costs/${id}/edit`);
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
    <div className="costs-page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Custos', current: true },
        ]}
      />

      <PageHeader
        title="Gestão de Custos"
        description="Registre e acompanhe custos operacionais"
        action={
          <Button onClick={handleCreate} icon={Plus} variant="primary">
            Novo Custo
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      <div className="costs-summary">
        <Card className="summary-card">
          <div className="summary-content">
            <div className="summary-icon">
              <TrendingUp size={24} />
            </div>
            <div className="summary-info">
              <span className="label">Total de Custos</span>
              <span className="value">{formatCurrency(totalCosts)}</span>
              <span className="subtitle">{filteredCosts.length} registros</span>
            </div>
          </div>
        </Card>
      </div>

      <Card className="costs-filters">
        <div className="filter-row">
          <Input
            placeholder="Buscar por descrição..."
            icon={Search}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="filter-input"
          />
          <Select
            label="Tipo"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={[
              { value: '', label: 'Todos os tipos' },
              ...Object.entries(costTypeConfig).map(([value, { label }]) => ({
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
      ) : filteredCosts.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Nenhum custo registrado"
          description="Comece registrando um novo custo operacional"
          action={
            <Button onClick={handleCreate} variant="primary">
              Registrar Custo
            </Button>
          }
        />
      ) : (
        <Card className="costs-table">
          <Table>
            <thead>
              <tr>
                <th>Data</th>
                <th>Descrição</th>
                <th>Tipo</th>
                <th>Relacionado a</th>
                <th className="text-right">Valor</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredCosts.map((cost) => {
                const typeConfig = costTypeConfig[cost.tipo];
                const relatedTo = cost.serviceOrderId
                  ? `OS #${cost.serviceOrderId.substring(0, 8)}`
                  : cost.contractId
                    ? `Contrato ${cost.contractId.substring(0, 8)}`
                    : cost.vehicleId
                      ? `Veículo ${cost.vehicleId.substring(0, 8)}`
                      : cost.driverId
                        ? `Motorista ${cost.driverId.substring(0, 8)}`
                        : '-';

                return (
                  <tr key={cost.id}>
                    <td className="text-sm">
                      {formatDate(cost.dataCusto)}
                    </td>
                    <td className="font-medium">{cost.descricao}</td>
                    <td>
                      <span
                        className="type-badge"
                        style={{ backgroundColor: typeConfig.color }}
                      >
                        {typeConfig.label}
                      </span>
                    </td>
                    <td className="text-sm text-gray-600">{relatedTo}</td>
                    <td className="text-right font-mono font-semibold">
                      {formatCurrency(Number(cost.valor))}
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          className="action-btn"
                          onClick={() => handleEdit(cost.id)}
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="action-btn delete"
                          onClick={() => {
                            setSelectedCost(cost);
                            setShowDeleteDialog(true);
                          }}
                          title="Deletar"
                        >
                          <Trash2 size={16} />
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

      <Dialog
        isOpen={showDeleteDialog}
        title="Deletar Custo"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedCost(null);
        }}
      >
        <div className="dialog-content">
          <p>
            Tem certeza que deseja deletar este custo: <strong>{selectedCost?.descricao}</strong>?
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Valor: <strong>{formatCurrency(selectedCost?.valor || 0)}</strong>
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Esta ação não pode ser desfeita.
          </p>
          <div className="dialog-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedCost(null);
              }}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              onClick={handleDelete}
              loading={deleting}
            >
              Deletar
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
