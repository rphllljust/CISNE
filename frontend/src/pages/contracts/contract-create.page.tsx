import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';

import { useCreateContract, BillingFrequency, ContractStatus } from '@/features/contracts/api/contracts.api';
import { httpClient } from '@/shared/api/http-client';
import { appRoutes } from '@/shared/constants/routes';
import { Alert, Button, Card, Input, PageHeader, Select } from '@/shared/ui';

export default function ContractCreatePage() {
  const navigate = useNavigate();
  const createMutation = useCreateContract();

  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState('');
  const [status, setStatus] = useState<ContractStatus>('DRAFT');
  const [billingFrequency, setBillingFrequency] = useState<BillingFrequency>('MONTHLY');
  const [monthlyValue, setMonthlyValue] = useState('');
  const [generateNfse, setGenerateNfse] = useState(false);
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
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

  const handleSubmit = async () => {
    createMutation.mutate(
      {
        code,
        title,
        clientId,
        status,
        billingFrequency,
        monthlyValue: monthlyValue ? Number(monthlyValue) : undefined,
        generateNfse,
        startDate: new Date(startDate).toISOString(),
        endDate: endDate ? new Date(endDate).toISOString() : undefined,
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
              onChange={(e: any) => setClientId(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb' }}
            >
              <option value="">Selecione...</option>
              {Array.isArray(clients) && clients.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name} ({c.taxId})</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Status</label>
            <select value={status} onChange={(e: any) => setStatus(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
              <option value="DRAFT">Rascunho</option>
              <option value="ACTIVE">Ativo</option>
              <option value="SUSPENDED">Suspenso</option>
            </select>
          </div>
        </div>
      </Card>

      <Card title="Configuracao Financeira">
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Frequencia</label>
            <select value={billingFrequency} onChange={(e: any) => setBillingFrequency(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
              <option value="MONTHLY">Mensal</option>
              <option value="BIMONTHLY">Bimestral</option>
              <option value="QUARTERLY">Trimestral</option>
              <option value="ANNUAL">Anual</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Valor Mensal (R$)</label>
            <Input type="number" step="0.01" value={monthlyValue} onChange={(e: any) => setMonthlyValue(e.target.value)} placeholder="0,00" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Inicio *</label>
            <Input type="date" value={startDate} onChange={(e: any) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Fim</label>
            <Input type="date" value={endDate} onChange={(e: any) => setEndDate(e.target.value)} />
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
            <textarea value={serviceScope} onChange={(e: any) => setServiceScope(e.target.value)}
              style={{ width: '100%', minHeight: '80px', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb', fontFamily: 'inherit' }}
              placeholder="Descreva o escopo dos servicos contratados..." />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Observacoes</label>
            <textarea value={notes} onChange={(e: any) => setNotes(e.target.value)}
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
