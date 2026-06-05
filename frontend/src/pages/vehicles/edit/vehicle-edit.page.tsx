import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Button, Input, Alert, PageLoader } from '@/shared/ui';
import { vehiclesApi } from '@/features/vehicles/api/vehicles.api';

export function VehicleEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    placa: '',
    chassi: '',
    anoModelo: new Date().getFullYear(),
    km: 0,
    proximaManutencao: '',
  });

  useEffect(() => {
    const loadVehicle = async () => {
      if (!id) return;
      try {
        const vehicle = await vehiclesApi.getById(id);
        setFormData({
          placa: vehicle.placa,
          chassi: vehicle.chassi,
          anoModelo: vehicle.anoModelo,
          km: vehicle.km,
          proximaManutencao: vehicle.proximaManutencao || '',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar veículo');
      } finally {
        setLoading(false);
      }
    };

    loadVehicle();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setError(null);
    setSubmitting(true);

    try {
      await vehiclesApi.update(id, {
        placa: formData.placa,
        chassi: formData.chassi,
        anoModelo: formData.anoModelo,
        km: formData.km,
        proximaManutencao: formData.proximaManutencao || undefined,
      });
      navigate('/vehicles');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar veículo');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Veículos' }, { label: 'Editar' }]} />
      <PageHeader title={`Editar Veículo - ${formData.placa}`} />

      {error && {error} && <Alert variant="danger" title="Erro" message={error} />}

      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            label="Placa"
            value={formData.placa}
            onChange={(e) => setFormData({ ...formData, placa: e.target.value })}
            required
          />

          <Input
            label="Chassis"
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
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Atualizando...' : 'Atualizar Veículo'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
