import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit2,
  Send,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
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
  Dialog,
} from '@/shared/ui';
import { apiClient } from '@/shared/lib/api-client';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import '../measurements.css';

interface Measurement {
  id: string;
  contractId: string;
  mesPreparo: string;
  dataInicio: string;
  dataFim: string;
  status: 'EM_PREPARACAO' | 'ENVIADA' | 'APROVADA' | 'APROVADA_PARCIALMENTE' | 'REJEITADA';
  valorTotal: number;
  valorAprovado: number | null;
  dataEnvio: string | null;
  dataAprovacao: string | null;
  items: { id: string; quantity: number; totalPrice: number }[];
}

const statusConfig = {
  EM_PREPARACAO: { label: 'Em Preparação', color: 'gray' as const },
  ENVIADA: { label: 'Enviada', color: 'blue' as const },
  APROVADA: { label: 'Aprovada', color: 'green' as const },
  APROVADA_PARCIALMENTE: { label: 'Aprovada Parcialmente', color: 'orange' as const },
  REJEITADA: { label: 'Rejeitada', color: 'red' as const },
};

export function MeasurementsListPage() {
  const navigate = useNavigate();
  const [measurements, setMeasurements] = useState<Measurement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedMeasurement, setSelectedMeasurement] = useState<Measurement | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  useEffect(() => {
    loadMeasurements();
  }, []);

  const loadMeasurements = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/measurements');
      setMeasurements(response.data || []);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setMeasurements([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredMeasurements = measurements.filter((m) => {
    const matchesSearch = m.mesPreparo.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || m.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleSend = async (id: string) => {
    try {
      await apiClient.post(`/measurements/${id}/send`, {});
      await loadMeasurements();
      setSelectedMeasurement(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleCreate = () => {
    navigate('/measurements/create');
  };

  const handleDetail = (id: string) => {
    navigate(`/measurements/${id}`);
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
    <div className="measurements-page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Medições', current: true },
        ]}
      />

      <PageHeader
        title="Medições Mensais"
        description="Gerencie medições, aprovações e glosas"
        action={
          <Button onClick={handleCreate} icon={Plus} variant="primary">
            Nova Medição
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      <Card className="measurements-filters">
        <div className="filter-row">
          <Input
            placeholder="Buscar por período..."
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
      ) : filteredMeasurements.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Nenhuma medição encontrada"
          description="Comece criando uma nova medição"
          action={
            <Button onClick={handleCreate} variant="primary">
              Criar Medição
            </Button>
          }
        />
      ) : (
        <Card className="measurements-table">
          <Table>
            <thead>
              <tr>
                <th>Período</th>
                <th>Items</th>
                <th>Valor Total</th>
                <th>Valor Aprovado</th>
                <th>Status</th>
                <th>Data Envio</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredMeasurements.map((measurement) => (
                <tr key={measurement.id}>
                  <td className="font-medium">
                    {formatDate(measurement.mesPreparo)}
                  </td>
                  <td>{measurement.items.length}</td>
                  <td className="text-right font-mono">
                    {formatCurrency(measurement.valorTotal)}
                  </td>
                  <td className="text-right font-mono">
                    {measurement.valorAprovado
                      ? formatCurrency(measurement.valorAprovado)
                      : '-'}
                  </td>
                  <td>
                    <StatusBadge
                      status={statusConfig[measurement.status].label}
                      variant={statusConfig[measurement.status].color}
                    />
                  </td>
                  <td>
                    {measurement.dataEnvio
                      ? formatDate(measurement.dataEnvio)
                      : '-'}
                  </td>
                  <td>
                    <div className="actions-cell">
                      <button
                        className="action-btn"
                        onClick={() => handleDetail(measurement.id)}
                        title="Visualizar"
                      >
                        <Eye size={16} />
                      </button>
                      {measurement.status === 'EM_PREPARACAO' && (
                        <>
                          <button
                            className="action-btn"
                            onClick={() => navigate(`/measurements/${measurement.id}/edit`)}
                            title="Editar"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            className="action-btn send"
                            onClick={() => handleSend(measurement.id)}
                            title="Enviar"
                          >
                            <Send size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card>
      )}
    </div>
  );
}
