import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useCreateWebhook } from '@/features/webhooks/api/webhooks.api';
import { Alert, Button, Card, Input, PageHeader } from '@/shared/ui';

export default function WebhookCreatePage() {
  const navigate = useNavigate();
  const createMutation = useCreateWebhook();

  const [eventType, setEventType] = useState('os.created');
  const [targetUrl, setTargetUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [timeoutSeconds, setTimeoutSeconds] = useState(8);
  const [maxRetries, setMaxRetries] = useState(3);
  const [isActive, setIsActive] = useState(true);

  const handleSubmit = () => {
    createMutation.mutate(
      { eventType, targetUrl, secret: secret || undefined, timeoutSeconds, maxRetries, isActive },
      { onSuccess: () => navigate('/webhooks') }
    );
  };

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Integracoes"
        title="Novo Webhook"
        subtitle="Configure um disparo de evento para um sistema externo"
        actions={<Button variant="secondary" onClick={() => navigate('/webhooks')}>Voltar</Button>}
      />

      <Card title="Configuracao do Webhook">
        <div style={{ display: 'grid', gap: '1rem', gridTemplateColumns: '1fr 1fr' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Tipo de Evento *</label>
            <select value={eventType} onChange={(e: any) => setEventType(e.target.value)}
              style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #e5e7eb' }}>
              <option value="ALL">Todos os eventos</option>
              <option value="os.created">OS Criada</option>
              <option value="os.status_changed">Status OS Alterado</option>
              <option value="os.scheduled">OS Agendada</option>
              <option value="os.attendance_started">Atendimento Iniciado</option>
              <option value="os.finished">OS Finalizada</option>
              <option value="invoice.issued">Fatura Emitida</option>
              <option value="invoice.canceled">Fatura Cancelada</option>
              <option value="nfse.emitted">NFS-e Emitida</option>
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>URL de Destino *</label>
            <Input type="url" value={targetUrl} onChange={(e: any) => setTargetUrl(e.target.value)} placeholder="https://exemplo.com/webhook" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Chave Secreta</label>
            <Input type="password" value={secret} onChange={(e: any) => setSecret(e.target.value)} placeholder="Para assinatura HMAC" />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Timeout (segundos)</label>
            <Input type="number" min={3} max={30} value={timeoutSeconds} onChange={(e: any) => setTimeoutSeconds(Number(e.target.value))} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 500, marginBottom: '0.25rem' }}>Maximo de Tentativas</label>
            <Input type="number" min={1} max={5} value={maxRetries} onChange={(e: any) => setMaxRetries(Number(e.target.value))} />
          </div>
          <div>
            <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', fontWeight: 500, marginTop: '1.5rem' }}>
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
              Ativo (comecar a disparar imediatamente)
            </label>
          </div>
        </div>
      </Card>

      <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
        <Button variant="secondary" onClick={() => navigate('/webhooks')}>Cancelar</Button>
        <Button onClick={handleSubmit} disabled={!eventType || !targetUrl || createMutation.isPending}>
          {createMutation.isPending ? 'Criando...' : 'Criar Webhook'}
        </Button>
      </div>

      {createMutation.isError && (
        <Alert variant="danger" title="Erro" message={createMutation.error?.message ?? 'Erro ao criar webhook'} />
      )}
    </section>
  );
}
