import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Button, Input, Alert, Select } from '@/shared/ui';
import { driversApi } from '@/features/drivers/api/drivers.api';

export function DriverCreatePage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    nome: '',
    cpf: '',
    cnh: '',
    cnhVencimentoEm: '',
    categoriaCnh: 'D',
    dataContratacao: new Date().toISOString().split('T')[0],
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      await driversApi.create({
        nome: formData.nome,
        cpf: formData.cpf,
        cnh: formData.cnh,
        cnhVencimentoEm: formData.cnhVencimentoEm ? new Date(formData.cnhVencimentoEm).toISOString() : new Date().toISOString(),
        categoriaCnh: formData.categoriaCnh,
        dataContratacao: formData.dataContratacao ? new Date(formData.dataContratacao).toISOString() : new Date().toISOString(),
      });
      navigate('/drivers');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar motorista');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Motoristas' }, { label: 'Novo' }]} />
      <PageHeader title="Novo Motorista" />

      {error && {error} && <Alert variant="danger" title="Erro" message={error} />}

      <Card>
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            label="Nome"
            placeholder="João da Silva"
            value={formData.nome}
            onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
            required
          />

          <Input
            label="CPF"
            placeholder="12345678900"
            value={formData.cpf}
            onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
            required
          />

          <Input
            label="CNH"
            placeholder="9876543210"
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
            <Button variant="primary" type="submit" disabled={loading}>
              {loading ? 'Criando...' : 'Criar Motorista'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
