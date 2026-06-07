import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Button, Input, Alert, Select, PageLoader } from '@/shared/ui';
import { costsApi } from '@/features/costs/api/costs.api';

export function CostEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    tipo: 'ABASTECIMENTO',
    descricao: '',
    valor: 0,
    dataCusto: '',
    vehicleId: '',
  });

  useEffect(() => {
    const loadCost = async () => {
      if (!id) return;
      try {
        const cost = await costsApi.getById(id);
        setFormData({
          tipo: cost.tipo,
          descricao: cost.descricao,
          valor: cost.valor,
          dataCusto: cost.dataCusto.split('T')[0] ?? '',
          vehicleId: cost.vehicleId || '',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar custo');
      } finally {
        setLoading(false);
      }
    };

    loadCost();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setError(null);
    setSubmitting(true);

    try {
      await costsApi.update(id, {
        tipo: formData.tipo,
        descricao: formData.descricao,
        valor: formData.valor,
        dataCusto: formData.dataCusto,
        vehicleId: formData.vehicleId || undefined,
      });
      navigate('/costs');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar custo');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Custos' }, { label: 'Editar' }]} />
      <PageHeader title={`Editar Custo - ${formData.descricao}`} />

      {error && {error} && <Alert variant="danger" title="Erro" message={error} />}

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
            value={formData.descricao}
            onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
            required
          />

          <Input
            label="Valor"
            type="number"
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
            value={formData.vehicleId}
            onChange={(e) => setFormData({ ...formData, vehicleId: e.target.value })}
          />

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => navigate('/costs')}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Atualizando...' : 'Atualizar Custo'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
