import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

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
} from '@/shared/ui';

interface Cost {
  id: string;
  descricao: string;
  tipo: string;
  valor: number;
  dataCusto: string;
}

export function CostsListPage() {
  const navigate = useNavigate();
  const [costs] = useState<Cost[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  const typeOptions = [
    { value: '', label: 'Todos os tipos' },
    { value: 'ABASTECIMENTO', label: 'Abastecimento' },
    { value: 'MANUTENCAO', label: 'Manutenção' },
    { value: 'MOTORISTA', label: 'Motorista' },
    { value: 'EQUIPAMENTO', label: 'Equipamento' },
    { value: 'OUTRO', label: 'Outro' },
  ];

  const filteredCosts = useMemo(
    () =>
      costs.filter((c) => {
        const matchesSearch = c.descricao.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesType = !typeFilter || c.tipo === typeFilter;
        return matchesSearch && matchesType;
      }),
    [costs, searchTerm, typeFilter]
  );

  const totalCosts = filteredCosts.reduce((sum, c) => sum + c.valor, 0);

  const columns: ColumnDef<Cost>[] = [
    {
      key: 'dataCusto',
      title: 'Data',
      render: (row) => new Date(row.dataCusto).toLocaleDateString('pt-BR'),
    },
    {
      key: 'descricao',
      title: 'Descrição',
      render: (row) => row.descricao,
    },
    {
      key: 'tipo',
      title: 'Tipo',
      render: (row) => row.tipo,
    },
    {
      key: 'valor',
      title: 'Valor',
      render: (row) =>
        new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(row.valor),
    },
  ];

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Custos' }]} />

      <PageHeader title="Gestão de Custos" />

      <div style={{ marginBottom: '1rem' }}>
        <Button variant="primary" onClick={() => navigate('/costs/create')}>
          <Plus size={16} style={{ marginRight: '0.5rem' }} />
          Novo Custo
        </Button>
      </div>

      <Card>
        <p style={{ margin: '0 0 1rem 0' }}>
          <strong>Total: </strong>
          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
            totalCosts
          )}
        </p>
      </Card>

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px', gap: '1rem' }}>
          <Input
            placeholder="Buscar por descrição..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          <Select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            options={typeOptions}
          />
        </div>
      </Card>

      {filteredCosts.length === 0 ? (
        <EmptyState
          title="Nenhum custo registrado"
          description="Comece registrando um novo custo operacional"
        />
      ) : (
        <Card>
          <DataTable columns={columns} rows={filteredCosts} />
        </Card>
      )}
    </div>
  );
}
