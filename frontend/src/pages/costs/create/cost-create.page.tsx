import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Button, Input, Alert, Select } from '@/shared/ui';
import { costsApi } from '@/features/costs/api/costs.api';

export function CostCreatePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    tipo: 'ABASTECIMENTO',
    descricao: '',
    valor: 0,
    dataCusto: new Date().toISOString().split('T')[0],
    vehicleId: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await costsApi.create({
        tipo: formData.tipo,
        descricao: formData.descricao,
        valor: formData.valor,
        dataCusto: formData.dataCusto,
        vehicleId: formData.vehicleId || undefined,
      });
      navigate('/costs');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar custo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Custos' }, { label: 'Novo' }]} />
      <PageHeader title="Novo Custo" />

      {error && <Alert variant="danger" title="Erro" message={error} />}

      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Select
            label="Tipo"
            value={formData.tipo}
            onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
            options={[
              { value: 'ABASTECIMENTO', label: 'Abastecimento' },
              { value: 'MANUTENCAO', label: 'Manutenção' },
              { value: 'MOTORISTA', label: 'Motorista' },
              { value: 'EQUIPAMENTO', label: 'Equipamento' },
              { value: 'OUTRO', label: 'Outro' },
            ]}
            required
          />

          <Input
            label="Descrição"
            placeholder="Descrição do custo"
            value={formData.descricao}
            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
            required
          />

          <Input
            label="Valor"
            type="number"
            placeholder="0.00"
            value={formData.valor}
            onChange={(e) => setFormData({ ...formData, valor: parseFloat(e.target.value) })}
            step="0.01"
            required
          />

          <Input
            label="Data"
            type="date"
            value={formData.dataCusto}
            onChange={(e) => setFormData({ ...formData, dataCusto: e.target.value })}
            required
          />

          <Input
            label="Veículo (opcional)"
            placeholder="ID do veículo"
            value={formData.vehicleId}
            onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
          />

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => navigate('/costs')}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar Custo'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
