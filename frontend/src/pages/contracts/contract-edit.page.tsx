import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { useContractById, useUpdateContract, BillingFrequency } from '@/features/contracts/api/contracts.api';
import { Alert, Button, Card, Input, PageHeader, Skeleton } from '@/shared/ui';

export default function ContractEditPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: contract, isLoading } = useContractById(id!);
  const updateMutation = useUpdateContract();

  const [title, setTitle] = useState('');
  const [monthlyValue, setMonthlyValue] = useState('');
  const [serviceScope, setServiceScope] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (contract) {
      setTitle(contract.title ?? '');
      setMonthlyValue(String(contract.monthlyValue ?? ''));
      setServiceScope(contract.serviceScope ?? '');
      setNotes(contract.notes ?? '');
    }
  }, [contract]);

  const handleSubmit = () => {
    updateMutation.mutate(
      { id: id!, title, monthlyValue: monthlyValue ? Number(monthlyValue) : undefined, serviceScope: serviceScope || undefined, notes: notes || undefined },
      { onSuccess: () => navigate(`/contracts/${id}`) }
    );
  };

  if (isLoading) return <section className="page-grid"><Skeleton height={64} /><Skeleton height={200} /></section>;
  if (!contract) return <Alert variant="danger" title="Contrato nao encontrado" message="Verifique o ID." />;

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Contratos"
        title={`Editar: ${contract.code}`}
        subtitle={contract.title}
        actions={<Button variant="secondary" onClick={() => navigate(`/contracts/${id}`)}>Voltar</Button>}
      />

      <Card title="Dados do Contrato">
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Titulo</label>
            <Input value={title} onChange={(e: any) => setTitle(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Valor Mensal (R$)</label>
            <Input type="number" step="0.01" value={monthlyValue} onChange={(e: any) => setMonthlyValue(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Escopo</label>
            <textarea value={serviceScope} onChange={(e: any) => setServiceScope(e.target.value)}
              style={{ width: '100%', minHeight: '80px', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontFamily: 'inherit' }} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Observacoes</label>
            <textarea value={notes} onChange={(e: any) => setNotes(e.target.value)}
              style={{ width: '100%', minHeight: '60px', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontFamily: 'inherit' }} />
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={() => navigate(`/contracts/${id}`)}>Cancelar</Button>
        <Button onClick={handleSubmit} disabled={updateMutation.isPending}>
          {updateMutation.isPending ? 'Salvando...' : 'Salvar Alteracoes'}
        </Button>
      </div>

      {updateMutation.isError && (
        <Alert variant="danger" title="Erro" message={updateMutation.error?.message ?? 'Erro ao atualizar'} />
      )}
    </section>
  );
}
