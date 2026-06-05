import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Button, Input, Alert } from '@/shared/ui';
import { vehiclesApi } from '@/features/vehicles/api/vehicles.api';

export function VehicleCreatePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    placa: '',
    chassi: '',
    anoModelo: new Date().getFullYear(),
    km: 0,
    proximaManutencao: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await vehiclesApi.create({
        placa: formData.placa,
        chassi: formData.chassi,
        anoModelo: formData.anoModelo,
        km: formData.km,
        proximaManutencao: formData.proximaManutencao || undefined,
      });
      navigate('/vehicles');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar veículo');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Veículos' }, { label: 'Novo' }]} />
      <PageHeader title="Novo Veículo" />

      {error && {error} && <Alert variant="danger" title="Erro" message={error} />}

      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            label="Placa"
            placeholder="ABC-1234"
            value={formData.placa}
            onChange={(e) => setFormData({ ...formData, placa: e.target.value })}
            required
          />

          <Input
            label="Chassis"
            placeholder="9BD123456789ABC12"
            value={formData.chassi}
            onChange={(e) => setFormData({ ...formData, chassi: e.target.value })}
            required
          />

          <Input
            label="Ano Modelo"
            type="number"
            value={formData.anoModelo}
            onChange={(e) => setFormData({ ...formData, anoModelo: parseInt(e.target.value) })}
            required
          />

          <Input
            label="KM Atual"
            type="number"
            value={formData.km}
            onChange={(e) => setFormData({ ...formData, km: parseInt(e.target.value) })}
          />

          <Input
            label="Próxima Manutenção (opcional)"
            type="date"
            value={formData.proximaManutencao}
            onChange={(e) => setFormData({ ...formData, proximaManutencao: e.target.value })}
          />

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => navigate('/vehicles')}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar Veículo'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
