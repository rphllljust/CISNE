import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import {
  downloadInvoicePdf,
  downloadInvoiceXml,
  useCancelInvoice,
  useInvoiceById,
  useSendInvoiceEmail,
  useUploadInvoiceAttachment
} from '@/features/invoices/api/invoices.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  StatusBadge
} from '@/shared/ui';

import '../../pages.css';

const statusLabel = { DRAFT: 'Rascunho', ISSUED: 'Emitida', CANCELED: 'Cancelada' };
const statusTone = { DRAFT: 'gray', ISSUED: 'green', CANCELED: 'red' } as const;

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

export function InvoiceDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const invoiceQuery = useInvoiceById(id);
  const cancelMutation = useCancelInvoice();
  const uploadMutation = useUploadInvoiceAttachment();
  const emailMutation = useSendInvoiceEmail();
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const [showCancel, setShowCancel] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showEmail, setShowEmail] = useState(false);
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [includePdf, setIncludePdf] = useState(true);
  const [includeXml, setIncludeXml] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  const invoice = invoiceQuery.data;
  const attachments = invoice?.attachments ?? [];

  async function handleCancel(): Promise<void> {
    if (!cancelReason.trim()) return;
    await cancelMutation.mutateAsync({ id, reason: cancelReason });
    setShowCancel(false);
    void invoiceQuery.refetch();
  }

  async function handleUploadAttachment(file: File): Promise<void> {
    await uploadMutation.mutateAsync({ id, file, category: 'DOCUMENT' });
    setFeedback(`Anexo ${file.name} enviado com sucesso.`);
    void invoiceQuery.refetch();
  }

  async function handleSendEmail(): Promise<void> {
    const result = await emailMutation.mutateAsync({
      id,
      to: emailTo.trim() || undefined,
      subject: emailSubject.trim() || undefined,
      message: emailMessage.trim() || undefined,
      includePdf,
      includeXml
    });
    setShowEmail(false);
    setFeedback(`E-mail enviado para ${result.to} com ${result.attachmentCount} anexo(s).`);
  }

  async function handleDownloadPdf(): Promise<void> {
    await downloadInvoicePdf(id);
    setFeedback('PDF baixado com sucesso.');
  }

  async function handleDownloadXml(): Promise<void> {
    await downloadInvoiceXml(id);
    setFeedback('XML baixado com sucesso.');
  }

  if (invoiceQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={64} />
        <Skeleton height={200} />
        <Skeleton height={120} />
      </section>
    );
  }

  if (invoiceQuery.isError || !invoice) {
    return (
      <section className="page-grid">
        <Alert
          variant="danger"
          title="Nota fiscal nao encontrada"
          message={getApiErrorMessage(invoiceQuery.error)}
          action={<Button variant="secondary" onClick={() => void navigate(appRoutes.invoices)}>Voltar para notas fiscais</Button>}
        />
      </section>
    );
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Financeiro"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Notas Fiscais', to: appRoutes.invoices },
              { label: String(invoice.invoiceNumber) }
            ]}
          />
        }
        title={invoice.displayNumber}
        subtitle={`Ordem de Servico #${invoice.serviceOrder?.orderNumber ?? '-'} - ${invoice.client?.name ?? '-'}`}
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <StatusBadge label={statusLabel[invoice.status]} tone={statusTone[invoice.status]} />
            {invoice.status === 'ISSUED' ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleDownloadPdf().catch((error) => setFeedback(getApiErrorMessage(error)))}
                >
                  Baixar PDF
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => void handleDownloadXml().catch((error) => setFeedback(getApiErrorMessage(error)))}
                >
                  Baixar XML
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setEmailTo(invoice.client?.email ?? '');
                    setEmailSubject(`Nota fiscal ${invoice.displayNumber}`);
                    setEmailMessage('');
                    setIncludePdf(true);
                    setIncludeXml(true);
                    setShowEmail(true);
                  }}
                >
                  Enviar por e-mail
                </Button>
              </>
            ) : null}
            <Button variant="secondary" size="sm" onClick={() => uploadInputRef.current?.click()}>
              Upload anexo
            </Button>
            {invoice.status !== 'CANCELED' ? (
              <Button variant="danger" size="sm" onClick={() => setShowCancel(true)}>
                Cancelar Nota Fiscal
              </Button>
            ) : null}
          </div>
        }
      />

      {feedback ? (
        <Alert
          variant="info"
          title="Operacao concluida"
          message={feedback}
          action={<Button variant="secondary" size="sm" onClick={() => setFeedback(null)}>Fechar</Button>}
        />
      ) : null}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Card>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>
            DADOS DO CLIENTE
          </h3>
          <dl style={{ display: 'grid', gap: '0.5rem' }}>
            <div>
              <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nome</dt>
              <dd style={{ fontWeight: 600 }}>{invoice.client?.name ?? '-'}</dd>
            </div>
            <div>
              <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>CPF/CNPJ</dt>
              <dd style={{ fontFamily: 'var(--font-mono)', fontSize: '0.875rem' }}>{invoice.client?.taxId ?? '-'}</dd>
            </div>
            <div>
              <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>E-mail</dt>
              <dd>{invoice.client?.email ?? '-'}</dd>
            </div>
          </dl>
        </Card>

        <Card>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>
            DETALHES DA NOTA FISCAL
          </h3>
          <dl style={{ display: 'grid', gap: '0.5rem' }}>
            <div>
              <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Emitida em</dt>
              <dd>{invoice.issueDate ? formatDateTime(invoice.issueDate) : '-'}</dd>
            </div>
            <div>
              <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Vencimento</dt>
              <dd>{invoice.dueDate ? formatDateTime(invoice.dueDate) : '-'}</dd>
            </div>
            {invoice.nfse?.numero ? (
              <div>
                <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>NFS-e vinculada</dt>
                <dd>
                  {invoice.nfse.serie}-{invoice.nfse.numero}
                </dd>
              </div>
            ) : null}
            {invoice.canceledAt ? (
              <div>
                <dt style={{ fontSize: '0.75rem', color: 'var(--danger)' }}>Cancelada em</dt>
                <dd style={{ color: 'var(--danger)' }}>{formatDateTime(invoice.canceledAt)}</dd>
              </div>
            ) : null}
            {invoice.cancellationReason ? (
              <div>
                <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Motivo do cancelamento</dt>
                <dd style={{ color: 'var(--text-soft)' }}>{invoice.cancellationReason}</dd>
              </div>
            ) : null}
          </dl>
        </Card>
      </div>

      <Card>
        <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>
          RESUMO FINANCEIRO
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
          {[
            { label: 'Valor Bruto', value: invoice.grossAmount },
            { label: 'Desconto', value: invoice.discountAmount },
            { label: 'Imposto', value: invoice.taxAmount },
            { label: 'Valor Liquido', value: invoice.netAmount, highlight: true }
          ].map(({ label, value, highlight }) => (
            <div
              key={label}
              style={{
                textAlign: 'center',
                padding: '1rem',
                background: highlight ? 'var(--primary-subtle)' : 'var(--surface-raised)',
                borderRadius: '0.5rem'
              }}
            >
              <div style={{ fontSize: '0.75rem', color: highlight ? 'var(--primary)' : 'var(--text-muted)', marginBottom: 4 }}>{label}</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: highlight ? 'var(--primary)' : 'var(--text)' }}>
                {formatCurrency(value)}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {invoice.description ? (
        <Card>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-muted)' }}>DESCRICAO</h3>
          <p style={{ color: 'var(--text-soft)', lineHeight: 1.6 }}>{invoice.description}</p>
        </Card>
      ) : null}

      <Card title="Anexos da nota" subtitle="Arquivos persistidos no backend.">
        {attachments.length > 0 ? (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  alignItems: 'center',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.75rem',
                  border: '1px solid var(--border)',
                  background: 'var(--surface-raised)'
                }}
              >
                <div>
                  <div style={{ fontWeight: 600 }}>{attachment.originalFileName}</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--text-soft)' }}>
                    {attachment.mimeType} - {(attachment.sizeBytes / 1024).toFixed(1)} KB
                  </div>
                </div>
                <a href={attachment.downloadUrl} target="_blank" rel="noreferrer">
                  <Button variant="secondary" size="sm">
                    Baixar
                  </Button>
                </a>
              </div>
            ))}
          </div>
        ) : (
          <p style={{ color: 'var(--text-soft)' }}>Nenhum anexo cadastrado para esta nota.</p>
        )}
      </Card>

      {invoice.serviceOrder ? (
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link to={`${appRoutes.serviceOrders}/${invoice.serviceOrderId}`}>
            <Button variant="secondary">Ver Ordem de Servico #{invoice.serviceOrder.orderNumber}</Button>
          </Link>
        </div>
      ) : null}

      <input
        ref={uploadInputRef}
        type="file"
        accept=".pdf,.xml,image/*"
        hidden
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (!file) return;
          try {
            await handleUploadAttachment(file);
          } catch (error) {
            setFeedback(getApiErrorMessage(error));
          }
        }}
      />

      <Modal open={showCancel} title="Cancelar Nota Fiscal" onClose={() => setShowCancel(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ color: 'var(--text-soft)' }}>
            Esta acao nao pode ser desfeita. Informe o motivo do cancelamento da nota <strong>{invoice.invoiceNumber}</strong>.
          </p>
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'block', marginBottom: '0.25rem' }}>
              Motivo *
            </label>
            <textarea
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              rows={3}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid var(--border)',
                borderRadius: '0.375rem',
                background: 'var(--surface)',
                color: 'var(--text)',
                fontSize: '0.875rem',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
              placeholder="Descreva o motivo do cancelamento..."
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowCancel(false)}>
              Voltar
            </Button>
            <Button
              variant="danger"
              disabled={!cancelReason.trim() || cancelMutation.isPending}
              onClick={() => void handleCancel()}
            >
              {cancelMutation.isPending ? 'Cancelando...' : 'Confirmar cancelamento'}
            </Button>
          </div>

          {cancelMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(cancelMutation.error)} /> : null}
        </div>
      </Modal>

      <Modal open={showEmail} title="Enviar nota por e-mail" onClose={() => setShowEmail(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <Input
            label="Destinatario"
            value={emailTo}
            onChange={(e) => setEmailTo(e.target.value)}
            placeholder={invoice.client?.email ?? 'cliente@exemplo.com'}
          />
          <Input
            label="Assunto"
            value={emailSubject}
            onChange={(e) => setEmailSubject(e.target.value)}
            placeholder={`Nota fiscal ${invoice.displayNumber}`}
          />
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'block', marginBottom: '0.25rem' }}>
              Mensagem
            </label>
            <textarea
              value={emailMessage}
              onChange={(e) => setEmailMessage(e.target.value)}
              rows={4}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                border: '1px solid var(--border)',
                borderRadius: '0.375rem',
                background: 'var(--surface)',
                color: 'var(--text)',
                fontSize: '0.875rem',
                resize: 'vertical',
                boxSizing: 'border-box'
              }}
              placeholder="Mensagem opcional..."
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" checked={includePdf} onChange={(e) => setIncludePdf(e.target.checked)} />
            Anexar PDF
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input type="checkbox" checked={includeXml} onChange={(e) => setIncludeXml(e.target.checked)} />
            Anexar XML
          </label>

          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowEmail(false)}>
              Cancelar
            </Button>
            <Button disabled={emailMutation.isPending} onClick={() => void handleSendEmail()}>
              {emailMutation.isPending ? 'Enviando...' : 'Enviar'}
            </Button>
          </div>

          {emailMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(emailMutation.error)} /> : null}
        </div>
      </Modal>
    </section>
  );
}
