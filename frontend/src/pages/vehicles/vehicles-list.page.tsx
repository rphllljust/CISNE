import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, Edit2 } from 'lucide-react';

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
} from '@/shared/ui';

interface Vehicle {
  id: string;
  placa: string;
  anoModelo: number | null;
  km: number | null;
  status: string;
}

export function VehiclesListPage() {
  const navigate = useNavigate();
  const [vehicles] = useState<Vehicle[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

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
  ];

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
        isOpen={showDeleteDialog}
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
            <Button variant="danger">Deletar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
