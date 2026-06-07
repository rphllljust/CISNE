import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Button, Input, Alert, Select, PageLoader } from '@/shared/ui';
import { driversApi } from '@/features/drivers/api/drivers.api';

export function DriverEditPage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    cpf: '',
    cnh: '',
    cnhVencimentoEm: '',
    categoriaCnh: 'D',
    dataContratacao: '',
  });

  useEffect(() => {
    const loadDriver = async () => {
      if (!id) return;
      try {
        const driver = await driversApi.getById(id);
        setFormData({
          nome: driver.nome,
          cpf: driver.cpf,
          cnh: driver.cnh,
          cnhVencimentoEm: driver.cnhVencimentoEm.split('T')[0] ?? '',
          categoriaCnh: driver.categoriaCnh,
          dataContratacao: driver.dataContratacao.split('T')[0] ?? '',
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Erro ao carregar motorista');
      } finally {
        setLoading(false);
      }
    };

    loadDriver();
  }, [id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setError(null);
    setSubmitting(true);

    try {
      await driversApi.update(id, {
        nome: formData.nome,
        cpf: formData.cpf,
        cnh: formData.cnh,
        cnhVencimentoEm: formData.cnhVencimentoEm ? new Date(formData.cnhVencimentoEm).toISOString() : new Date().toISOString(),
        categoriaCnh: formData.categoriaCnh,
        dataContratacao: formData.dataContratacao ? new Date(formData.dataContratacao).toISOString() : new Date().toISOString(),
      });
      navigate('/drivers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar motorista');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoader />;

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Motoristas' }, { label: 'Editar' }]} />
      <PageHeader title={`Editar Motorista - ${formData.nome}`} />

      {error && {error} && <Alert variant="danger" title="Erro" message={error} />}

      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            label="Nome"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            required
          />

          <Input
            label="CPF"
            value={formData.cpf}
            onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
            required
          />

          <Input
            label="CNH"
            value={formData.cnh}
            onChange={(e) => setFormData({ ...formData, cnh: e.target.value })}
            required
          />

          <Input
            label="CNH Vencimento"
            type="date"
            value={formData.cnhVencimentoEm}
            onChange={(e) => setFormData({ ...formData, cnhVencimentoEm: e.target.value })}
            required
          />

          <Select
            label="Categoria CNH"
            value={formData.categoriaCnh}
            onChange={(e) => setFormData({ ...formData, categoriaCnh: e.target.value })}
            options={[
              { value: 'A', label: 'A' },
              { value: 'B', label: 'B' },
              { value: 'C', label: 'C' },
              { value: 'D', label: 'D' },
              { value: 'E', label: 'E' },
            ]}
          />

          <Input
            label="Data Contratação"
            type="date"
            value={formData.dataContratacao}
            onChange={(e) => setFormData({ ...formData, dataContratacao: e.target.value })}
            required
          />

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => navigate('/drivers')}>
              Cancelar
            </Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? 'Atualizando...' : 'Atualizar Motorista'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
