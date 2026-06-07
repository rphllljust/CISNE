import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';

import { useClients } from '@/features/clients/api/clients.api';
import {
  createServiceOrder,
  deleteUploadedServiceOrderAttachment,
  uploadServiceOrderAttachment,
  useServiceOrderCatalog
} from '@/features/service-orders/api/service-orders.api';
import { useUsers } from '@/features/users/api/users.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Skeleton
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import {
  attachmentCategoryOptions,
  attachmentDraftsToPayload,
  createAttachmentDraft,
  markAttachmentError,
  markAttachmentUploaded,
  markAttachmentUploading,
  formatAttachmentSize,
  type AttachmentDraft
} from '../service-order-attachments';
import {
  getFieldsForSector,
  groupServiceTypesByCategory,
  resolveSectorFromCategoryName,
  serviceOrderSectorNames
} from '../service-order-taxonomy';
import '../../pages.css';

const createServiceOrderSchema = z.object({
  clientId: z.string().uuid('Selecione um cliente valido.'),
  serviceTypeId: z.string().uuid('Selecione um tipo de servico valido.'),
  title: z.string().min(3, 'O titulo deve ter no minimo 3 caracteres.'),
  description: z.string().min(10, 'A descricao deve ter no minimo 10 caracteres.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  estimatedValue: z.string().optional(),
  scheduledStartAt: z.string().optional(),
  scheduledEndAt: z.string().optional()
});

type CreateServiceOrderValues = z.infer<typeof createServiceOrderSchema>;

function toIso(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }

  return new Date(value).toISOString();
}

function toNumber(value?: string): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

function getInitialCategoryId(catalog: ReturnType<typeof groupServiceTypesByCategory>): string {
  return catalog[0]?.id ?? '';
}

export function CreateServiceOrderPage(): React.JSX.Element {
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const catalogQuery = useServiceOrderCatalog();
  const clientsQuery = useClients({ page: 1, limit: 200, active: true });
  const usersQuery = useUsers({ page: 1, limit: 200, status: 'ACTIVE' });

  const serviceTypeGroups = useMemo(() => groupServiceTypesByCategory(catalogQuery.data), [catalogQuery.data]);
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const [dynamicValues, setDynamicValues] = useState<Record<string, string>>({});
  const [attachmentDrafts, setAttachmentDrafts] = useState<AttachmentDraft[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const attachmentHasPending = attachmentDrafts.some(
    (attachment) => attachment.status === 'pending' || attachment.status === 'uploading'
  );
  const attachmentHasErrors = attachmentDrafts.some((attachment) => attachment.status === 'error');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors }
  } = useForm<CreateServiceOrderValues>({
    resolver: zodResolver(createServiceOrderSchema),
    defaultValues: {
      clientId: '',
      serviceTypeId: '',
      title: '',
      description: '',
      priority: 'MEDIUM',
      estimatedValue: '',
      scheduledStartAt: '',
      scheduledEndAt: ''
    }
  });

  const selectedServiceTypeId = watch('serviceTypeId');

  useEffect(() => {
    if (!catalogQuery.data || selectedCategoryId) {
      return;
    }

    setSelectedCategoryId(getInitialCategoryId(serviceTypeGroups));
  }, [catalogQuery.data, selectedCategoryId, serviceTypeGroups]);

  useEffect(() => {
    if (!selectedServiceTypeId || !catalogQuery.data) {
      return;
    }

    const serviceType = catalogQuery.data.serviceTypes.find((item) => item.id === selectedServiceTypeId);
    if (serviceType && serviceType.categoryId !== selectedCategoryId) {
      setSelectedCategoryId(serviceType.categoryId);
    }
  }, [catalogQuery.data, selectedCategoryId, selectedServiceTypeId]);

  const selectedCategory = serviceTypeGroups.find((group) => group.id === selectedCategoryId);
  const selectedSector = resolveSectorFromCategoryName(selectedCategory?.name);
  const conditionalFields = getFieldsForSector(selectedSector);

  async function handleAttachmentSelection(files: File[]): Promise<void> {
    const drafts = files.map(createAttachmentDraft);
    setAttachmentDrafts((current) => [...current, ...drafts.map(markAttachmentUploading)]);

    await Promise.all(
      drafts.map(async (draft) => {
        try {
          const uploaded = await uploadServiceOrderAttachment(draft.sourceFile as File, draft.category);
          setAttachmentDrafts((current) =>
            current.map((item) => (item.id === draft.id ? markAttachmentUploaded(item, uploaded) : item))
          );
        } catch (error) {
          const message = getApiErrorMessage(error);
          pushToast({ type: 'error', message });
          setAttachmentDrafts((current) =>
            current.map((item) => (item.id === draft.id ? markAttachmentError(item, message) : item))
          );
        }
      })
    );
  }

  async function handleRemoveAttachment(attachment: AttachmentDraft): Promise<void> {
    if (attachment.status === 'uploaded' && attachment.storagePath) {
      try {
        await deleteUploadedServiceOrderAttachment(attachment.storagePath);
      } catch (error) {
        pushToast({ type: 'error', message: getApiErrorMessage(error) });
        return;
      }
    }

    setAttachmentDrafts((current) => current.filter((item) => item.id !== attachment.id));
  }

  const createMutation = useMutation({
    mutationFn: async (values: CreateServiceOrderValues) => {
      const payload = {
        clientId: values.clientId,
        serviceTypeId: values.serviceTypeId,
        title: values.title,
        description: values.description,
        priority: values.priority,
        estimatedValue: toNumber(values.estimatedValue),
        scheduledStartAt: toIso(values.scheduledStartAt),
        scheduledEndAt: toIso(values.scheduledEndAt),
        attachments: attachmentDraftsToPayload(attachmentDrafts),
        dynamicFields: dynamicValues,
        internalNotes: dynamicValues.internalNotes,
        customerNotes: dynamicValues.customerNotes
      };

      return createServiceOrder(payload);
    },
    onSuccess: (data) => {
      pushToast({ type: 'success', message: `Ordem de servico #${data.orderNumber} criada.` });
      void navigate(`${appRoutes.serviceOrders}/${data.id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (catalogQuery.isLoading || clientsQuery.isLoading || usersQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={520} />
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
              { label: 'Nova ordem de servico' }
            ]}
          />
        }
        title="Criar ordem de servico"
        subtitle="Registre locacoes, transportes e servicos prestados com campos condicionais por setor."
        actions={
          <Button variant="secondary" onClick={() => void navigate(appRoutes.serviceOrders)}>
            Cancelar
          </Button>
        }
      />

      <Card>
        <form
          className="page-grid"
          onSubmit={(event) => {
            void handleSubmit((values) => createMutation.mutate(values))(event);
          }}
        >
          <div className="inline-form">
            <Select
              label="Cliente"
              error={errors.clientId?.message}
              options={[
                { value: '', label: 'Selecione o cliente...' },
                ...(clientsQuery.data?.items ?? []).map((client) => ({ value: client.id, label: client.name }))
              ]}
              {...register('clientId')}
            />
            <Select
              label="Prioridade"
              error={errors.priority?.message}
              options={[
                { value: 'LOW', label: 'Baixa' },
                { value: 'MEDIUM', label: 'Media' },
                { value: 'HIGH', label: 'Alta' },
                { value: 'CRITICAL', label: 'Critica' }
              ]}
              {...register('priority')}
            />
          </div>

          <div className="inline-form">
            <Input label="Titulo da OS" placeholder="Ex.: Transporte de carga fracionada" error={errors.title?.message} {...register('title')} />
            <Input
              label="Valor estimado"
              type="number"
              step="0.01"
              placeholder="0,00"
              error={errors.estimatedValue?.message}
              {...register('estimatedValue')}
            />
          </div>

          <div className="field">
            <label>Descricao do servico</label>
            <textarea
              rows={4}
              placeholder="Descreva o contexto operacional, o objetivo e os criterios de conclusao..."
              style={{ resize: 'vertical', minHeight: 110 }}
              {...register('description')}
            />
            {errors.description ? <p className="field-error">{errors.description.message}</p> : null}
          </div>

          <div className="inline-form">
            <Input type="datetime-local" label="Inicio previsto" {...register('scheduledStartAt')} />
            <Input type="datetime-local" label="Conclusao prevista" {...register('scheduledEndAt')} />
          </div>

          <hr className="section-divider" />

          <div className="inline-form">
            <Select
              label="Setor"
              value={selectedCategoryId}
              onChange={(event) => {
                setSelectedCategoryId(event.target.value);
                setValue('serviceTypeId', '');
              }}
              options={[
                { value: '', label: 'Selecione o setor...' },
                ...serviceTypeGroups.map((group) => ({ value: group.id, label: group.name }))
              ]}
            />
            <Select
              label="Tipo de servico"
              error={errors.serviceTypeId?.message}
              {...register('serviceTypeId')}
              options={[
                { value: '', label: selectedCategory ? 'Selecione o tipo...' : 'Escolha um setor primeiro' },
                ...(selectedCategory?.serviceTypes ?? []).map((serviceType) => ({
                  value: serviceType.id,
                  label: serviceType.name
                }))
              ]}
            />
          </div>

          <div className="inline-form">
            <Input
              label="Cidade/UF"
              placeholder="Porto Velho / RO"
              onChange={(event) => setDynamicValues((current) => ({ ...current, operationCity: event.target.value }))}
              value={dynamicValues.operationCity ?? ''}
            />
            <Input
              label="Local de execucao"
              placeholder="Pátio, obra, porto, cliente..."
              onChange={(event) => setDynamicValues((current) => ({ ...current, operationLocation: event.target.value }))}
              value={dynamicValues.operationLocation ?? ''}
            />
          </div>

          <div className="inline-form">
            <Input
              label="Responsavel interno"
              placeholder="Nome do responsavel ou equipe"
              onChange={(event) => setDynamicValues((current) => ({ ...current, internalResponsible: event.target.value }))}
              value={dynamicValues.internalResponsible ?? ''}
            />
            <Input
              label="Aprovacao do cliente"
              placeholder="Nome do aprovador"
              onChange={(event) => setDynamicValues((current) => ({ ...current, clientApprover: event.target.value }))}
              value={dynamicValues.clientApprover ?? ''}
            />
          </div>

          <div className="inline-form">
            <Select
              label="Servico recorrente?"
              value={dynamicValues.isRecurring ?? ''}
              onChange={(event) => setDynamicValues((current) => ({ ...current, isRecurring: event.target.value }))}
              options={[
                { value: '', label: 'Selecione...' },
                { value: 'sim', label: 'Sim' },
                { value: 'nao', label: 'Nao' }
              ]}
            />
            <Select
              label="Necessita aprovacao do cliente?"
              value={dynamicValues.requiresApproval ?? ''}
              onChange={(event) => setDynamicValues((current) => ({ ...current, requiresApproval: event.target.value }))}
              options={[
                { value: '', label: 'Selecione...' },
                { value: 'sim', label: 'Sim' },
                { value: 'nao', label: 'Nao' }
              ]}
            />
          </div>

          <hr className="section-divider" />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 12 }}>
              <div>
                <p className="detail-field-label" style={{ marginBottom: 4 }}>
                  Anexos
                </p>
                <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.82rem' }}>
                  Selecione arquivos para registrar os metadados do anexo junto com a OS.
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => fileInputRef.current?.click()}
              >
                Adicionar arquivos
              </Button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              hidden
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                if (!files.length) {
                  return;
                }

                void handleAttachmentSelection(files);
                event.target.value = '';
              }}
            />
            <div style={{ display: 'grid', gap: 10 }}>
              {attachmentDrafts.length === 0 ? (
                <div className="empty-state" style={{ padding: '14px 16px' }}>
                  Nenhum anexo selecionado.
                </div>
              ) : (
                attachmentDrafts.map((attachment) => (
                  <div
                    key={attachment.id}
                    style={{
                      display: 'grid',
                      gap: 10,
                      padding: 14,
                      border: '1px solid var(--border-subtle)',
                      borderRadius: 14,
                      background: 'var(--surface-elevated)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                      <div>
                        <strong>{attachment.originalFileName}</strong>
                        <p style={{ margin: '4px 0 0', color: 'var(--text-soft)', fontSize: '0.78rem' }}>
                          {attachment.mimeType} • {formatAttachmentSize(attachment.sizeBytes ?? 0)}
                        </p>
                        <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                          {attachment.status === 'uploading'
                            ? 'Enviando arquivo...'
                            : attachment.status === 'error'
                              ? `Falha no upload: ${attachment.error ?? 'erro desconhecido'}`
                              : attachment.status === 'uploaded'
                                ? 'Upload concluido'
                                : 'Aguardando upload'}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => void handleRemoveAttachment(attachment)}
                      >
                        Remover
                      </Button>
                    </div>
                    <div className="inline-form">
                      <Select
                        label="Categoria"
                        value={attachment.category}
                        onChange={(event) =>
                          setAttachmentDrafts((current) =>
                            current.map((item) =>
                              item.id === attachment.id
                                ? { ...item, category: event.target.value as AttachmentDraft['category'] }
                                : item
                            )
                          )
                        }
                        options={attachmentCategoryOptions.map((option) => ({
                          value: option.value,
                          label: option.label
                        }))}
                      />
                      <Input label="Storage path" value={attachment.storagePath ?? 'gerado apos upload'} readOnly />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {attachmentHasPending ? <Alert variant="info" message="Aguarde o envio dos anexos antes de salvar a OS." /> : null}
          {attachmentHasErrors ? (
            <Alert
              variant="warning"
              message="Existe pelo menos um anexo com falha de upload. Remova ou tente novamente antes de salvar."
            />
          ) : null}

          <hr className="section-divider" />

          <div>
            <p className="detail-field-label" style={{ marginBottom: 10 }}>
              Campos condicionais de {serviceOrderSectorNames[selectedSector]}
            </p>
            <div className="inline-form">
              {conditionalFields.map((field) => (
                <Input
                  key={field.key}
                  type={field.type ?? 'text'}
                  label={field.label}
                  placeholder={field.placeholder}
                  value={dynamicValues[field.key] ?? ''}
                  onChange={(event) => setDynamicValues((current) => ({ ...current, [field.key]: event.target.value }))}
                  inputMode={field.type === 'number' ? 'decimal' : undefined}
                />
              ))}
            </div>
          </div>

          <div className="inline-form">
            <div className="field">
              <label>Observacoes internas</label>
              <textarea
                rows={4}
                placeholder="Uso interno, planejamento, observações de operação..."
                value={dynamicValues.internalNotes ?? ''}
                onChange={(event) => setDynamicValues((current) => ({ ...current, internalNotes: event.target.value }))}
              />
            </div>
            <div className="field">
              <label>Observacoes para o cliente</label>
              <textarea
                rows={4}
                placeholder="Texto de acompanhamento ou alinhamento com o cliente..."
                value={dynamicValues.customerNotes ?? ''}
                onChange={(event) => setDynamicValues((current) => ({ ...current, customerNotes: event.target.value }))}
              />
            </div>
          </div>

          <Alert
            variant="info"
            message={`O setor selecionado é ${serviceOrderSectorNames[selectedSector].toLowerCase()}. Os dados específicos são salvos como campos condicionais da OS.`}
          />

          {createMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(createMutation.error)} /> : null}

          <div className="form-actions">
            <Button variant="secondary" onClick={() => void navigate(appRoutes.serviceOrders)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={createMutation.isPending || attachmentHasPending || attachmentHasErrors}>
              {createMutation.isPending ? 'Criando...' : 'Criar ordem de servico'}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
