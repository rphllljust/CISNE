import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Trash2,
  Eye,
  Edit2,
  AlertCircle,
  Wrench,
  Lock,
  AlertTriangle,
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
import './vehicles.css';

interface Vehicle {
  id: string;
  placa: string;
  chassi: string | null;
  motor: string | null;
  cor: string | null;
  anoFabricacao: number | null;
  anoModelo: number | null;
  km: number | null;
  status: 'DISPONIVEL' | 'EM_SERVICO' | 'EM_MANUTENCAO' | 'BLOQUEADO' | 'AGUARDANDO_DOCUMENTO';
  ativo: boolean;
  proximaManutencao: string | null;
  seguroVencimentoEm: string | null;
  ipvaVencimentoEm: string | null;
  createdAt: string;
}

const statusConfig = {
  DISPONIVEL: { label: 'Disponível', color: 'green' as const, icon: '✓' },
  EM_SERVICO: { label: 'Em Serviço', color: 'blue' as const, icon: '→' },
  EM_MANUTENCAO: { label: 'Em Manutenção', color: 'orange' as const, icon: Wrench },
  BLOQUEADO: { label: 'Bloqueado', color: 'red' as const, icon: Lock },
  AGUARDANDO_DOCUMENTO: { label: 'Aguardando Doc.', color: 'gray' as const, icon: AlertTriangle },
};

export function VehiclesListPage() {
  const navigate = useNavigate();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/vehicles');
      setVehicles(response.data || []);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch = v.placa.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || v.status === statusFilter;
    return matchesSearch && matchesStatus && v.ativo;
  });

  const handleDelete = async () => {
    if (!selectedVehicle) return;

    try {
      setDeleting(true);
      await apiClient.delete(`/vehicles/${selectedVehicle.id}`);
      await loadVehicles();
      setShowDeleteDialog(false);
      setSelectedVehicle(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleCreate = () => {
    navigate('/vehicles/create');
  };

  const handleEdit = (id: string) => {
    navigate(`/vehicles/${id}/edit`);
  };

  return (
    <div className="vehicles-page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Veículos', current: true },
        ]}
      />

      <PageHeader
        title="Gestão de Veículos"
        description="Cadastre e gerencie a frota de veículos"
        action={
          <Button onClick={handleCreate} icon={Plus} variant="primary">
            Novo Veículo
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      <Card className="vehicles-filters">
        <div className="filter-row">
          <Input
            placeholder="Buscar por placa..."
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
      ) : filteredVehicles.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Nenhum veículo encontrado"
          description="Comece adicionando um novo veículo à frota"
          action={
            <Button onClick={handleCreate} variant="primary">
              Cadastrar Veículo
            </Button>
          }
        />
      ) : (
        <Card className="vehicles-table">
          <Table>
            <thead>
              <tr>
                <th>Placa</th>
                <th>Chassis</th>
                <th>Ano</th>
                <th>KM</th>
                <th>Status</th>
                <th>Próx. Manutenção</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredVehicles.map((vehicle) => {
                const config = statusConfig[vehicle.status];
                return (
                  <tr key={vehicle.id}>
                    <td className="font-medium text-lg">{vehicle.placa}</td>
                    <td className="font-mono text-sm">
                      {vehicle.chassi?.substring(0, 8)}...
                    </td>
                    <td>{vehicle.anoModelo || '-'}</td>
                    <td className="text-right font-mono">
                      {vehicle.km ? `${vehicle.km.toLocaleString()}` : '-'}
                    </td>
                    <td>
                      <StatusBadge
                        status={config.label}
                        variant={config.color}
                      />
                    </td>
                    <td>
                      {vehicle.proximaManutencao
                        ? new Date(vehicle.proximaManutencao).toLocaleDateString('pt-BR')
                        : '-'}
                    </td>
                    <td>
                      <div className="actions-cell">
                        <button
                          className="action-btn"
                          onClick={() => handleEdit(vehicle.id)}
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="action-btn delete"
                          onClick={() => {
                            setSelectedVehicle(vehicle);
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
        title="Deletar Veículo"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedVehicle(null);
        }}
      >
        <div className="dialog-content">
          <p>
            Tem certeza que deseja deletar o veículo <strong>{selectedVehicle?.placa}</strong>?
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Esta ação não pode ser desfeita.
          </p>
          <div className="dialog-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedVehicle(null);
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
