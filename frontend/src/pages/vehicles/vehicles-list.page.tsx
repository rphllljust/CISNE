import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2 } from 'lucide-react';

import {
  PageHeader,
  Breadcrumbs,
  Button,
  Card,
  Input,
  Select,
  DataTable,
  type ColumnDef,
  EmptyState,
  Modal,
  Alert,
  PageLoader,
} from '@/shared/ui';
import { vehiclesApi, type Vehicle } from '@/features/vehicles/api/vehicles.api';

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

  const loadVehicles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await vehiclesApi.list(statusFilter || undefined);
      setVehicles(data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar veículos');
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    void loadVehicles();
  }, [loadVehicles]);

  const handleDelete = async () => {
    if (!selectedVehicle) return;
    setDeleting(true);
    try {
      await vehiclesApi.delete(selectedVehicle.id);
      setVehicles(vehicles.filter((v) => v.id !== selectedVehicle.id));
      setShowDeleteDialog(false);
      setSelectedVehicle(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao deletar veículo');
    } finally {
      setDeleting(false);
    }
  };

  const statusOptions = [
    { value: '', label: 'Todos os status' },
    { value: 'DISPONIVEL', label: 'Disponível' },
    { value: 'EM_SERVICO', label: 'Em Serviço' },
    { value: 'EM_MANUTENCAO', label: 'Em Manutenção' },
    { value: 'BLOQUEADO', label: 'Bloqueado' },
  ];

  const filteredVehicles = useMemo(
    () =>
      vehicles.filter((v) => {
        const matchesSearch = v.placa.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = !statusFilter || v.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [vehicles, searchTerm, statusFilter]
  );

  const columns: ColumnDef<Vehicle>[] = [
    {
      key: 'placa',
      title: 'Placa',
      render: (row) => row.placa,
    },
    {
      key: 'anoModelo',
      title: 'Ano',
      render: (row) => row.anoModelo || '-',
    },
    {
      key: 'km',
      title: 'KM',
      render: (row) => (row.km ? row.km.toLocaleString() : '-'),
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => row.status,
    },
    {
      key: 'actions',
      title: 'Ações',
      render: (row) => (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button
            onClick={() => navigate(`/vehicles/${row.id}/edit`)}
            style={{ padding: '0.5rem', cursor: 'pointer', border: 'none', background: 'none' }}
          >
            <Edit2 size={16} />
          </button>
          <button
            onClick={() => {
              setSelectedVehicle(row);
              setShowDeleteDialog(true);
            }}
            style={{ padding: '0.5rem', cursor: 'pointer', border: 'none', background: 'none', color: 'red' }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      ),
    },
  ];

  if (loading) return <PageLoader />;

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Veículos' }]} />

      <PageHeader title="Gestão de Veículos" />

      <div style={{ marginBottom: '1rem' }}>
        <Button variant="primary" onClick={() => navigate('/vehicles/create')}>
          <Plus size={16} style={{ marginRight: '0.5rem' }} />
          Novo Veículo
        </Button>
      </div>

      {error && <Alert variant="danger" title="Erro" message={error} />}

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '1rem' }}>
          <Input
            placeholder="Buscar por placa..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={statusOptions}
          />
        </div>
      </Card>

      {filteredVehicles.length === 0 ? (
        <EmptyState
          title="Nenhum veículo encontrado"
          description="Comece adicionando um novo veículo à frota"
        />
      ) : (
        <Card>
          <DataTable columns={columns} rows={filteredVehicles} rowKey={(r) => r.id} />
        </Card>
      )}

      <Modal
        open={showDeleteDialog}
        title="Deletar Veículo"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedVehicle(null);
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p>Tem certeza que deseja deletar {selectedVehicle?.placa}?</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedVehicle(null);
              }}
            >
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleting}>
              {deleting ? 'Deletando...' : 'Deletar'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
