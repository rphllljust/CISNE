import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Trash2,
  Edit2,
  AlertCircle,
  AlertTriangle,
  Lock,
  Calendar,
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
import './drivers.css';

interface Driver {
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  cpf: string;
  cnh: string;
  cnhVencimentoEm: string;
  categoriaCnh: string;
  dataContratacao: string;
  status: 'DISPONIVEL' | 'EM_SERVICO' | 'BLOQUEADO' | 'DOCUMENTO_VENCIDO' | 'INATIVO';
  ativo: boolean;
  endereco: string | null;
  observacoes: string | null;
  createdAt: string;
}

const statusConfig = {
  DISPONIVEL: { label: 'Disponível', color: 'green' as const },
  EM_SERVICO: { label: 'Em Serviço', color: 'blue' as const },
  BLOQUEADO: { label: 'Bloqueado', color: 'red' as const },
  DOCUMENTO_VENCIDO: { label: 'Doc. Vencido', color: 'orange' as const },
  INATIVO: { label: 'Inativo', color: 'gray' as const },
};

export function DriversListPage() {
  const navigate = useNavigate();
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    loadDrivers();
  }, []);

  const loadDrivers = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/drivers');
      setDrivers(response.data || []);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
      setDrivers([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredDrivers = drivers.filter((d) => {
    const matchesSearch =
      d.nome.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.cpf.includes(searchTerm);
    const matchesStatus = !statusFilter || d.status === statusFilter;
    return matchesSearch && matchesStatus && d.ativo;
  });

  const handleDelete = async () => {
    if (!selectedDriver) return;

    try {
      setDeleting(true);
      await apiClient.delete(`/drivers/${selectedDriver.id}`);
      await loadDrivers();
      setShowDeleteDialog(false);
      setSelectedDriver(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleCreate = () => {
    navigate('/drivers/create');
  };

  const handleEdit = (id: string) => {
    navigate(`/drivers/${id}/edit`);
  };

  const isCNHExpired = (date: string) => {
    return new Date(date) < new Date();
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString('pt-BR');
  };

  return (
    <div className="drivers-page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Motoristas', current: true },
        ]}
      />

      <PageHeader
        title="Gestão de Motoristas"
        description="Cadastre e gerencie motoristas"
        action={
          <Button onClick={handleCreate} icon={Plus} variant="primary">
            Novo Motorista
          </Button>
        }
      />

      {error && <Alert variant="error">{error}</Alert>}

      <Card className="drivers-filters">
        <div className="filter-row">
          <Input
            placeholder="Buscar por nome ou CPF..."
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
      ) : filteredDrivers.length === 0 ? (
        <EmptyState
          icon={AlertCircle}
          title="Nenhum motorista encontrado"
          description="Comece adicionando um novo motorista"
          action={
            <Button onClick={handleCreate} variant="primary">
              Cadastrar Motorista
            </Button>
          }
        />
      ) : (
        <Card className="drivers-table">
          <Table>
            <thead>
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>CNH</th>
                <th>Categoria</th>
                <th>CNH Vence</th>
                <th>Status</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {filteredDrivers.map((driver) => {
                const config = statusConfig[driver.status];
                const cnhExpired = isCNHExpired(driver.cnhVencimentoEm);

                return (
                  <tr key={driver.id} className={cnhExpired ? 'expired-row' : ''}>
                    <td className="font-medium">{driver.nome}</td>
                    <td className="font-mono text-sm">{driver.cpf}</td>
                    <td className="font-mono text-sm">{driver.cnh}</td>
                    <td className="text-center font-bold">{driver.categoriaCnh}</td>
                    <td
                      className={`text-sm ${
                        cnhExpired ? 'text-red-600 font-bold' : ''
                      }`}
                    >
                      <div className="flex items-center gap-1">
                        {cnhExpired && <AlertTriangle size={14} />}
                        {formatDate(driver.cnhVencimentoEm)}
                      </div>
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
                          onClick={() => handleEdit(driver.id)}
                          title="Editar"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          className="action-btn delete"
                          onClick={() => {
                            setSelectedDriver(driver);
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
        title="Deletar Motorista"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedDriver(null);
        }}
      >
        <div className="dialog-content">
          <p>
            Tem certeza que deseja deletar o motorista <strong>{selectedDriver?.nome}</strong>?
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Esta ação não pode ser desfeita.
          </p>
          <div className="dialog-actions">
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedDriver(null);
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
