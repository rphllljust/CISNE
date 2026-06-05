import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, AlertTriangle } from 'lucide-react';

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

interface Driver {
  id: string;
  nome: string;
  cpf: string;
  cnhVencimentoEm: string;
  status: string;
}

export function DriversListPage() {
  const navigate = useNavigate();
  const [drivers] = useState<Driver[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);

  const statusOptions = [
    { value: '', label: 'Todos os status' },
    { value: 'DISPONIVEL', label: 'Disponível' },
    { value: 'BLOQUEADO', label: 'Bloqueado' },
    { value: 'DOCUMENTO_VENCIDO', label: 'Doc. Vencido' },
    { value: 'INATIVO', label: 'Inativo' },
  ];

  const isCNHExpired = (date: string) => new Date(date) < new Date();

  const filteredDrivers = useMemo(
    () =>
      drivers.filter((d) => {
        const matchesSearch =
          d.nome.toLowerCase().includes(searchTerm.toLowerCase()) || d.cpf.includes(searchTerm);
        const matchesStatus = !statusFilter || d.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [drivers, searchTerm, statusFilter]
  );

  const columns: ColumnDef<Driver>[] = [
    {
      key: 'nome',
      title: 'Nome',
      render: (row) => row.nome,
    },
    {
      key: 'cpf',
      title: 'CPF',
      render: (row) => row.cpf,
    },
    {
      key: 'cnhVencimentoEm',
      title: 'CNH Vence',
      render: (row) => {
        const expired = isCNHExpired(row.cnhVencimentoEm);
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: expired ? 'red' : 'inherit' }}>
            {expired && <AlertTriangle size={14} />}
            {new Date(row.cnhVencimentoEm).toLocaleDateString('pt-BR')}
          </div>
        );
      },
    },
    {
      key: 'status',
      title: 'Status',
      render: (row) => row.status,
    },
  ];

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Motoristas' }]} />

      <PageHeader title="Gestão de Motoristas" />

      <div style={{ marginBottom: '1rem' }}>
        <Button variant="primary" onClick={() => navigate('/drivers/create')}>
          <Plus size={16} style={{ marginRight: '0.5rem' }} />
          Novo Motorista
        </Button>
      </div>

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '1rem' }}>
          <Input
            placeholder="Buscar por nome ou CPF..."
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

      {filteredDrivers.length === 0 ? (
        <EmptyState
          title="Nenhum motorista encontrado"
          description="Comece adicionando um novo motorista"
        />
      ) : (
        <Card>
          <DataTable columns={columns} rows={filteredDrivers} rowKey={(r) => r.id} />
        </Card>
      )}

      <Modal
        isOpen={showDeleteDialog}
        title="Deletar Motorista"
        onClose={() => {
          setShowDeleteDialog(false);
          setSelectedDriver(null);
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <p>Tem certeza que deseja deletar {selectedDriver?.nome}?</p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteDialog(false);
                setSelectedDriver(null);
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
