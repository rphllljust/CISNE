import { useParams, useNavigate, Link } from 'react-router-dom';
import { useContractById, useCancelContract } from '@/features/contracts/api/contracts.api';
import { appRoutes } from '@/shared/constants/routes';
import { Alert, Button, Card, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';
import { formatDateTime } from '@/shared/lib/date';

const statusConfig: Record<string, { label: string; tone: 'info' | 'success' | 'warning' | 'danger' | 'muted' }> = {
  DRAFT: { label: 'Rascunho', tone: 'info' },
  ACTIVE: { label: 'Ativo', tone: 'success' },
  SUSPENDED: { label: 'Suspenso', tone: 'warning' },
  EXPIRED: { label: 'Expirado', tone: 'muted' },
  CANCELED: { label: 'Cancelado', tone: 'danger' }
};

const frequencyLabels: Record<string, string> = {
  MONTHLY: 'Mensal',
  BIMONTHLY: 'Bimestral',
  QUARTERLY: 'Trimestral',
  ANNUAL: 'Anual'
};

function formatCurrency(value: number | null | undefined): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value ?? 0);
}

export default function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const cancelMutation = useCancelContract();

  const { data: contract, isLoading, isError } = useContractById(id!);

  if (isLoading) {
    return <section className="page-grid"><Skeleton height={64} /><Skeleton height={300} /></section>;
  }

  if (isError || !contract) {
    return (
      <section className="page-grid">
        <PageHeader title="Contrato nao encontrado" subtitle="Verifique o ID e tente novamente." />
        <Alert variant="danger" title="Erro" message="Nao foi possivel carregar o contrato." />
        <Button variant="secondary" onClick={() => navigate('/contracts')}>Voltar</Button>
      </section>
    );
  }

  const status = statusConfig[contract.status] ?? statusConfig.DRAFT;
  const canCancel = contract.status === 'DRAFT' || contract.status === 'ACTIVE' || contract.status === 'SUSPENDED';

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Contratos"
        title={`${contract.title} (${contract.code})`}
        subtitle={contract.client?.name ?? 'Cliente nao informado'}
        actions={
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Link to={`/contracts/${contract.id}/edit`}>
              <Button variant="secondary">Editar</Button>
            </Link>
            <Button variant="secondary" onClick={() => navigate('/contracts')}>Voltar</Button>
          </div>
        }
      />

      <div style={{ display: 'grid', gap: '1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <Card>
            <div className="detail-field">
              <span className="detail-field-label">Status</span>
              <StatusBadge label={status.label} tone={status.tone} />
            </div>
          </Card>
          <Card>
            <div className="detail-field">
              <span className="detail-field-label">Valor Mensal</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 700 }}>{formatCurrency(contract.monthlyValue)}</span>
            </div>
          </Card>
          <Card>
            <div className="detail-field">
              <span className="detail-field-label">Frequencia</span>
              <span style={{ fontWeight: 500 }}>{frequencyLabels[contract.billingFrequency ?? ''] || '-'}</span>
            </div>
          </Card>
          <Card>
            <div className="detail-field">
              <span className="detail-field-label">Proximo Faturamento</span>
              <span style={{ fontWeight: 500 }}>{contract.nextBillingDate ? new Date(contract.nextBillingDate).toLocaleDateString('pt-BR') : '-'}</span>
            </div>
          </Card>
        </div>

        <Card title="Detalhes do Contrato">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="detail-field">
              <span className="detail-field-label">Cliente</span>
              <span className="detail-field-value">{contract.client?.name} ({contract.client?.taxId})</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Data de Inicio</span>
              <span className="detail-field-value">{new Date(contract.startDate).toLocaleDateString('pt-BR')}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Data de Fim</span>
              <span className="detail-field-value">{contract.endDate ? new Date(contract.endDate).toLocaleDateString('pt-BR') : 'Indeterminado'}</span>
            </div>
            <div className="detail-field">
              <span className="detail-field-label">Gerar NFS-e</span>
              <span className="detail-field-value">{contract.generateNfse ? 'Sim' : 'Nao'}</span>
            </div>
          </div>
        </Card>

        {contract.serviceScope && (
          <Card title="Escopo dos Servicos">
            <p style={{ whiteSpace: 'pre-wrap' }}>{contract.serviceScope}</p>
          </Card>
        )}

        {contract.notes && (
          <Card title="Observacoes">
            <p style={{ whiteSpace: 'pre-wrap', color: '#6b7280' }}>{contract.notes}</p>
          </Card>
        )}

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {canCancel && (
            <Button
              variant="danger"
              onClick={() => {
                if (window.confirm(`Tem certeza que deseja cancelar o contrato ${contract.code}?`)) {
                  cancelMutation.mutate(contract.id, {
                    onSuccess: () => navigate('/contracts')
                  });
                }
              }}
              disabled={cancelMutation.isPending}
            >
              {cancelMutation.isPending ? 'Cancelando...' : 'Cancelar Contrato'}
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}
