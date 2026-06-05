import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { useCreateContract } from '@/features/contracts/api/contracts.api';
import { httpClient } from '@/shared/api/http-client';
import { Alert, Button, Card, Input, PageHeader } from '@/shared/ui';

export default function ContractCreatePage() {
  const navigate = useNavigate();
  const createMutation = useCreateContract();

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState('');
  const [monthlyValue, setMonthlyValue] = useState('');
  const [generateNfse, setGenerateNfse] = useState(false);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState('');
  const [serviceScope, setServiceScope] = useState('');
  const [notes, setNotes] = useState('');

  const { data: clients } = useQuery({
    queryKey: ['clients-dropdown'],
    queryFn: async () => {
      const { data } = await httpClient.get<Array<{ id: string; name: string; taxId: string }>>('/clients', { params: { limit: 200 } });
      return data;
    }
  });

  const handleSubmit = () => {
    createMutation.mutate(
      {
        code,
        title,
        clientId,
        monthlyValue: monthlyValue ? Number(monthlyValue) : undefined,
        generateNfse,
        startDate: `${startDate}T00:00:00.000Z`,
        endDate: endDate ? `${endDate}T00:00:00.000Z` : undefined,
        serviceScope: serviceScope || undefined,
        notes: notes || undefined
      },
      {
        onSuccess: (data) => {
          navigate(`/contracts/${data.id}`);
        }
      }
    );
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Contratos"
        title="Novo Contrato"
        subtitle="Crie um contrato de faturamento recorrente"
        actions={
          <Button variant="secondary" onClick={() => navigate('/contracts')}>Voltar</Button>
        }
      />

      <Card title="Informacoes Basicas">
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Codigo *</label>
            <Input value={code} onChange={(e: any) => setCode(e.target.value)} placeholder="Ex: CONT-001" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Titulo *</label>
            <Input value={title} onChange={(e: any) => setTitle(e.target.value)} placeholder="Ex: Manutencao Mensal" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Cliente *</label>
            <select
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb' }}
            >
              <option value="">Selecione...</option>
              {Array.isArray(clients) && clients.map((c) => (
                <option key={c.id} value={c.id}>{c.name} ({c.taxId})</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      <Card title="Configuracao Financeira">
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Valor Mensal (R$)</label>
            <Input type="number" step="0.01" value={monthlyValue} onChange={(e) => setMonthlyValue(e.target.value)} placeholder="0,00" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Inicio *</label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Fim</label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>
              <input type="checkbox" checked={generateNfse} onChange={(e) => setGenerateNfse(e.target.checked)} />
              Gerar NFS-e automaticamente
            </label>
          </div>
        </div>
      </Card>

      <Card title="Escopo e Observacoes">
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Escopo dos Servicos</label>
            <textarea value={serviceScope} onChange={(e) => setServiceScope(e.target.value)}
              style={{ width: '100%', minHeight: '80px', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontFamily: 'inherit' }}
              placeholder="Descreva o escopo dos servicos contratados..." />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Observacoes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              style={{ width: '100%', minHeight: '60px', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontFamily: 'inherit' }}
              placeholder="Observacoes internas..." />
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={() => navigate('/contracts')}>Cancelar</Button>
        <Button onClick={handleSubmit} disabled={!code || !title || !clientId || createMutation.isPending}>
          {createMutation.isPending ? 'Salvando...' : 'Criar Contrato'}
        </Button>
      </div>

      {createMutation.isError && (
        <Alert variant="danger" title="Erro ao criar" message={createMutation.error?.message ?? 'Erro desconhecido'} />
      )}
    </section>
  );
}
