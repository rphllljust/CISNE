import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';

import { serviceOrderStatusLabel, serviceOrderStatusTone } from '@/entities/service-order/status-map';
import {
  duplicateServiceOrder,
  transitionServiceOrderStatus,
  useAllowedTransitions,
  useServiceOrderById
} from '@/features/service-orders/api/service-orders.api';
import { appRoutes } from '@/shared/constants/routes';
import { queryKeys } from '@/shared/constants/query-keys';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import { formatDynamicFieldValue } from '@/shared/lib/dynamic-field-value';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Drawer,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import { getFieldsForSector, resolveSectorFromCategoryName, serviceOrderSectorNames } from '../service-order-taxonomy';

import '../../pages.css';

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function formatCurrency(value?: string | number | null): string {
  if (value === null || value === undefined || value === '') return '-';
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isNaN(parsed) ? '-' : currency.format(parsed);
}

function DetailField({ label, value }: { label: string; value: React.ReactNode }): React.JSX.Element {
  return (
    <div className="detail-field">
      <span className="detail-field-label">{label}</span>
      <span className="detail-field-value">{value}</span>
    </div>
  );
}

export function ServiceOrderDetailPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [targetStatus, setTargetStatus] = useState<'COMPLETED' | 'CANCELED' | ''>('');
  const [transitionReason, setTransitionReason] = useState('');

  const serviceOrderQuery = useServiceOrderById(id);
  const order = serviceOrderQuery.data;

  const sector = resolveSectorFromCategoryName(order?.serviceType?.categoryName);
  const conditionalFields = useMemo(() => getFieldsForSector(sector), [sector]);
  const transitionsQuery = useAllowedTransitions(order?.status ?? '');

  const transitionMutation = useMutation({
    mutationFn: async ({ toStatus, reason }: { toStatus: string; reason?: string }) =>
      transitionServiceOrderStatus(id, toStatus, reason),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.serviceOrderById(id) });
      await queryClient.invalidateQueries({ queryKey: ['service-orders'] });
      pushToast({ type: 'success', message: 'Status atualizado com sucesso.' });
      setDrawerOpen(false);
      setConfirmModalOpen(false);
      setTargetStatus('');
      setTransitionReason('');
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  const duplicateMutation = useMutation({
    mutationFn: () => duplicateServiceOrder(id),
    onSuccess: (data) => {
      pushToast({ type: 'success', message: `OS #${data.orderNumber} duplicada.` });
      void navigate(`${appRoutes.serviceOrders}/${data.id}`);
    },
    onError: (error) => pushToast({ type: 'error', message: getApiErrorMessage(error) })
  });

  if (serviceOrderQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <div className="detail-grid">
          <Skeleton height={420} />
          <Skeleton height={280} />
        </div>
      </section>
    );
  }

  if (serviceOrderQuery.isError || !order) {
    return (
      <section className="page-grid">
        <PageHeader title="Ordem de Servico" subtitle="Nao foi possivel carregar os dados da ordem de servico." />
        <Alert
          variant="danger"
          message={getApiErrorMessage(serviceOrderQuery.error)}
          action={
            <Button variant="secondary" onClick={() => void navigate(-1)}>
              Voltar
            </Button>
          }
        />
      </section>
    );
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operacoes"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Ordens de Servico', to: appRoutes.serviceOrders },
              { label: `OS #${order.orderNumber}` }
            ]}
          />
        }
        title={`OS #${order.orderNumber}`}
        subtitle={order.title}
        actions={
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <StatusBadge label={serviceOrderStatusLabel[order.status]} tone={serviceOrderStatusTone[order.status]} />
            <Link to={appRoutes.serviceOrderPrint.replace(':id', order.id)}>
              <Button variant="secondary">Imprimir / PDF</Button>
            </Link>
            <Button variant="secondary" onClick={() => void duplicateMutation.mutateAsync()}>
              Duplicar
            </Button>
            <Link to={`${appRoutes.serviceOrders}/${id}/edit`}>
              <Button>Editar</Button>
            </Link>
            <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
              Status
            </Button>
            <Button variant="secondary" onClick={() => void navigate(-1)}>
              Voltar
            </Button>
          </div>
        }
      />

      <div className="detail-grid">
        <div className="page-grid">
          <Card title="Resumo operacional" subtitle="Visao geral da ordem de servico">
            <div className="detail-fields">
              <DetailField label="Cliente" value={order.client?.name ?? '-'} />
              <DetailField label="CPF/CNPJ" value={order.client?.taxId ?? '-'} />
              <DetailField label="Setor" value={serviceOrderSectorNames[sector]} />
              <DetailField label="Tipo de serviço" value={order.serviceType?.name ?? '-'} />
              <DetailField label="Responsável" value={order.assignedTechnician?.fullName ?? order.assignedTeam?.name ?? '-'} />
              <DetailField label="Status" value={<StatusBadge label={serviceOrderStatusLabel[order.status]} tone={serviceOrderStatusTone[order.status]} />} />
              <DetailField label="Prioridade" value={order.priority} />
              <DetailField label="Aberta em" value={formatDateTime(order.openedAt)} />
              <DetailField label="Início previsto" value={formatDateTime(order.scheduledStartAt)} />
              <DetailField label="Fim previsto" value={formatDateTime(order.scheduledEndAt)} />
              <DetailField label="Conclusão" value={formatDateTime(order.completedAt)} />
              <DetailField label="Prazo SLA" value={formatDateTime(order.slaDueAt)} />
            </div>
            <hr className="section-divider" />
            <DetailField label="Descrição" value={<span style={{ lineHeight: 1.7 }}>{order.description}</span>} />
          </Card>

          <Card title="Dados do cliente e operação" subtitle="Informações principais da execução">
            <div className="detail-fields">
              <DetailField label="Contato" value={order.client?.contactName ?? '-'} />
              <DetailField label="Telefone" value={order.client?.mobile ?? order.client?.phone ?? '-'} />
              <DetailField label="E-mail" value={order.client?.email ?? '-'} />
              <DetailField
                label="Local"
                value={
                  order.locationAddress
                    ? `${order.locationAddress.street}, ${order.locationAddress.number}`
                    : formatDynamicFieldValue(
                        order.dynamicFields.find((item) => item.fieldKey === 'operationLocation')?.value
                      )
                }
              />
              <DetailField
                label="Cidade/UF"
                value={
                  order.locationAddress
                    ? `${order.locationAddress.city}/${order.locationAddress.state}`
                    : formatDynamicFieldValue(order.dynamicFields.find((item) => item.fieldKey === 'operationCity')?.value)
                }
              />
              <DetailField label="Observações do cliente" value={order.customerNotes ?? '-'} />
              <DetailField label="Observações internas" value={order.internalNotes ?? '-'} />
            </div>
          </Card>

          <Card title="Campos condicionais" subtitle="Dados específicos do setor selecionado">
            <div className="detail-fields">
              {conditionalFields.map((field) => {
                const value = order.dynamicFields.find((item) => item.fieldKey === field.key)?.value;
                return <DetailField key={field.key} label={field.label} value={formatDynamicFieldValue(value)} />;
              })}
            </div>
          </Card>

          <Card title="Histórico da OS" subtitle="Linha do tempo imutável de mudanças">
            <div className="timeline">
              {order.statusHistory.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Nenhuma transição registrada.</p>
              ) : (
                order.statusHistory.map((item) => (
                  <article key={item.id} className="timeline-item">
                    <div />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 4 }}>
                        <StatusBadge label={item.fromStatus ? serviceOrderStatusLabel[item.fromStatus] : 'Criada'} tone={item.fromStatus ? serviceOrderStatusTone[item.fromStatus] : 'gray'} />
                        <ArrowRight size={12} style={{ color: 'var(--text-muted)' }} />
                        <StatusBadge label={serviceOrderStatusLabel[item.toStatus]} tone={serviceOrderStatusTone[item.toStatus]} />
                      </div>
                      <p className="timeline-time">{formatDateTime(item.changedAt)}</p>
                      {item.reason ? <p style={{ fontSize: '0.82rem', color: 'var(--text-soft)', marginTop: 2 }}>{item.reason}</p> : null}
                    </div>
                  </article>
                ))
              )}
            </div>
          </Card>
        </div>

        <div className="page-grid">
          <Card title="Financeiro" subtitle="Valores previstos e realizados">
            <div className="detail-fields">
              <DetailField label="Valor estimado" value={formatCurrency(order.estimatedValue)} />
              <DetailField label="Valor executado" value={formatCurrency(order.costValue)} />
              <DetailField label="Status financeiro" value={order.costValue ? 'Executado' : 'Não faturado'} />
            </div>
          </Card>

          <Card title="Anexos" subtitle="Documentos relacionados à OS">
            <div style={{ display: 'grid', gap: 12 }}>
              {order.attachments.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Nenhum anexo cadastrado.</p>
              ) : (
                order.attachments.map((attachment) => (
                  <div key={attachment.id} style={{ display: 'grid', gap: 4, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                    <a
                      href={attachment.downloadUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontWeight: 700, color: 'var(--brand-600)' }}
                    >
                      {attachment.originalFileName}
                    </a>
                    <span style={{ color: 'var(--text-soft)', fontSize: '0.78rem' }}>
                      {attachment.category} • {attachment.mimeType} • {Math.round(attachment.sizeBytes / 1024)} KB
                    </span>
                  </div>
                ))
              )}
            </div>
          </Card>

          <Card title="Comentários internos" subtitle="Registro operacional e observações">
            <div style={{ display: 'grid', gap: 12 }}>
              {order.comments.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Nenhum comentário registrado.</p>
              ) : (
                order.comments.map((comment) => (
                  <div key={comment.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                    <p style={{ margin: 0, lineHeight: 1.6 }}>{comment.message}</p>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{formatDateTime(comment.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Transição de status"
        subtitle="Escolha uma transição permitida pelo fluxo atual da OS."
        footer={
          <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
            Fechar
          </Button>
        }
      >
        {transitionsQuery.isLoading ? (
          <Skeleton height={120} />
        ) : transitionsQuery.isError ? (
          <Alert variant="danger" message="Falha ao carregar as transições disponíveis." />
        ) : (
          <div className="page-grid">
            <Select
              label="Mover para"
              value={targetStatus}
              onChange={(event) => setTargetStatus(event.target.value as 'COMPLETED' | 'CANCELED' | '')}
              options={[
                { value: '', label: 'Selecione...' },
                ...(transitionsQuery.data ?? []).map((status) => ({
                  value: status,
                  label: serviceOrderStatusLabel[status as keyof typeof serviceOrderStatusLabel] ?? status
                }))
              ]}
            />
            <Input
              label="Motivo / observação"
              placeholder="Explique a mudança ou o fechamento..."
              value={transitionReason}
              onChange={(event) => setTransitionReason(event.target.value)}
            />
            <Button
              disabled={!targetStatus || transitionMutation.isPending}
              onClick={() => {
                if (!targetStatus) return;
                if (targetStatus === 'COMPLETED' || targetStatus === 'CANCELED') {
                  setConfirmModalOpen(true);
                  return;
                }
                void transitionMutation.mutateAsync({ toStatus: targetStatus, reason: transitionReason || undefined });
              }}
            >
              {transitionMutation.isPending ? 'Aplicando...' : 'Confirmar transição'}
            </Button>
          </div>
        )}
      </Drawer>

      <Modal
        open={confirmModalOpen}
        title={targetStatus === 'COMPLETED' ? 'Finalizar OS' : 'Cancelar OS'}
        onClose={() => setConfirmModalOpen(false)}
      >
        <div style={{ display: 'grid', gap: 14 }}>
          <Alert
            variant={targetStatus === 'COMPLETED' ? 'info' : 'warning'}
            message={
              targetStatus === 'COMPLETED'
                ? 'Confirme a finalização desta ordem de serviço.'
                : 'Cancelar esta OS exige confirmação e motivo.'
            }
          />
          <Input
            label="Motivo"
            value={transitionReason}
            onChange={(event) => setTransitionReason(event.target.value)}
            placeholder="Informe o motivo..."
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Button variant="secondary" onClick={() => setConfirmModalOpen(false)}>
              Voltar
            </Button>
            <Button
              variant={targetStatus === 'CANCELED' ? 'danger' : 'primary'}
              disabled={transitionMutation.isPending}
              onClick={() => {
                if (!targetStatus) return;
                void transitionMutation.mutateAsync({ toStatus: targetStatus, reason: transitionReason || undefined });
              }}
            >
              {transitionMutation.isPending ? 'Processando...' : 'Confirmar'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
