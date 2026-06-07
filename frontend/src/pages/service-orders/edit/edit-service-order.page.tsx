import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { z } from 'zod';

import { useClients } from '@/features/clients/api/clients.api';
import {
  deleteUploadedServiceOrderAttachment,
  updateServiceOrder,
  uploadServiceOrderAttachment,
  useServiceOrderById,
  useServiceOrderCatalog,
  type UpdateServiceOrderInput
} from '@/features/service-orders/api/service-orders.api';
import { useUsers } from '@/features/users/api/users.api';
import { queryKeys } from '@/shared/constants/query-keys';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDynamicFieldValue } from '@/shared/lib/dynamic-field-value';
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
  getFieldsForSector,
  groupServiceTypesByCategory,
  resolveSectorFromCategoryName,
  serviceOrderSectorNames
} from '../service-order-taxonomy';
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

import '../../pages.css';

const editServiceOrderSchema = z.object({
  clientId: z.string().uuid('Selecione um cliente valido.'),
  serviceTypeId: z.string().uuid('Selecione um tipo de servico valido.'),
  title: z.string().min(3, 'O titulo deve ter no minimo 3 caracteres.'),
  description: z.string().min(10, 'A descricao deve ter no minimo 10 caracteres.'),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
  estimatedValue: z.string().optional(),
  scheduledStartAt: z.string().optional(),
  scheduledEndAt: z.string().optional()
});

type EditServiceOrderValues = z.infer<typeof editServiceOrderSchema>;

function toInputDateTime(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function toIso(value?: string): string | undefined {
  if (!value) return undefined;
  return new Date(value).toISOString();
}

function toNumber(value?: string): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isNaN(parsed) ? undefined : parsed;
}

export function EditServiceOrderPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const catalogQuery = useServiceOrderCatalog();
  const clientsQuery = useClients({ page: 1, limit: 200, active: true });
  const usersQuery = useUsers({ page: 1, limit: 200, status: 'ACTIVE' });
  const serviceOrderQuery = useServiceOrderById(id);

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
    reset,
    watch,
    setValue,
    formState: { errors }
  } = useForm<EditServiceOrderValues>({
    resolver: zodResolver(editServiceOrderSchema),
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
    if (!serviceOrderQuery.data || selectedCategoryId) {
      return;
    }

    const category = serviceTypeGroups.find(
      (group) => group.id === serviceOrderQuery.data.serviceType?.categoryId
    );
    setSelectedCategoryId(category?.id ?? serviceTypeGroups[0]?.id ?? '');
  }, [selectedCategoryId, serviceOrderQuery.data, serviceTypeGroups]);

  useEffect(() => {
    if (!serviceOrderQuery.data) {
      return;
    }

    reset({
      clientId: serviceOrderQuery.data.clientId,
      serviceTypeId: serviceOrderQuery.data.serviceTypeId,
      title: serviceOrderQuery.data.title,
      description: serviceOrderQuery.data.description,
      priority: serviceOrderQuery.data.priority,
      estimatedValue: serviceOrderQuery.data.estimatedValue ?? '',
      scheduledStartAt: toInputDateTime(serviceOrderQuery.data.scheduledStartAt),
      scheduledEndAt: toInputDateTime(serviceOrderQuery.data.scheduledEndAt)
    });

    setDynamicValues(
      (serviceOrderQuery.data.dynamicFields ?? []).reduce<Record<string, string>>((acc, item) => {
        acc[item.fieldKey] = formatDynamicFieldValue(item.value);
        return acc;
      }, {
        internalNotes: serviceOrderQuery.data.internalNotes ?? '',
        customerNotes: serviceOrderQuery.data.customerNotes ?? '',
        operationCity: serviceOrderQuery.data.locationAddress?.city ?? '',
        operationLocation: serviceOrderQuery.data.locationAddress
          ? serviceOrderQuery.data.locationAddress.label ??
            `${serviceOrderQuery.data.locationAddress.street}, ${serviceOrderQuery.data.locationAddress.number}`
          : '',
        internalResponsible:
          serviceOrderQuery.data.assignedTechnician?.fullName ?? serviceOrderQuery.data.assignedTeam?.name ?? '',
        clientApprover: ''
      })
    );
  }, [reset, serviceOrderQuery.data]);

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

  const updateMutation = useMutation({
    mutationFn: async (values: EditServiceOrderValues) => {
      const payload: UpdateServiceOrderInput = {
        clientId: values.clientId,
        serviceTypeId: values.serviceTypeId,
        title: values.title,
        description: values.description,
        priority: values.priority,
        estimatedValue: toNumber(values.estimatedValue),
        scheduledStartAt: toIso(values.scheduledStartAt),
        scheduledEndAt: toIso(values.scheduledEndAt),
        internalNotes: dynamicValues.internalNotes?.trim() || undefined,
        customerNotes: dynamicValues.customerNotes?.trim() || undefined,
        attachments: attachmentDraftsToPayload(attachmentDrafts),
        dynamicFields: dynamicValues
      };

      return updateServiceOrder(id, payload);
    },
    onSuccess: async (data) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.serviceOrderById(id) });
      await queryClient.invalidateQueries({ queryKey: ['service-orders'] });
      pushToast({ type: 'success', message: `Ordem de servico #${data.orderNumber} atualizada.` });
      void navigate(`${appRoutes.serviceOrders}/${id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (catalogQuery.isLoading || clientsQuery.isLoading || usersQuery.isLoading || serviceOrderQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={520} />
      </section>
    );
  }

  if (serviceOrderQuery.isError || !serviceOrderQuery.data) {
    return (
      <section className="page-grid">
        <PageHeader title="Editar Ordem de Servico" subtitle="Nao foi possivel carregar os detalhes da ordem de servico." />
        <Alert
          variant="danger"
          message={getApiErrorMessage(serviceOrderQuery.error)}
          action={
            <Button variant="secondary" size="sm" onClick={() => void navigate(-1)}>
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
              { label: `OS #${serviceOrderQuery.data.orderNumber}`, to: `${appRoutes.serviceOrders}/${id}` },
              { label: 'Editar' }
            ]}
          />
        }
        title={`Editar OS #${serviceOrderQuery.data.orderNumber}`}
        subtitle="Ajuste dados operacionais, setor, valores e campos condicionais da ordem."
        actions={
          <div style={{ display: 'flex', gap: 8 }}>
            <Button variant="secondary" onClick={() => void navigate(-1)}>
              Cancelar
            </Button>
            <Button
              disabled={updateMutation.isPending || attachmentHasPending || attachmentHasErrors}
              onClick={() => void handleSubmit((v) => updateMutation.mutate(v))()}
            >
              {updateMutation.isPending ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </div>
        }
      />

      <Card>
        <form
          className="page-grid"
          onSubmit={(event) => {
            void handleSubmit((values) => updateMutation.mutate(values))(event);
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
            <Input label="Titulo da OS" error={errors.title?.message} {...register('title')} />
            <Input
              label="Valor estimado"
              type="number"
              step="0.01"
              error={errors.estimatedValue?.message}
              {...register('estimatedValue')}
            />
          </div>

          <div className="field">
            <label>Descricao do servico</label>
            <textarea rows={4} style={{ resize: 'vertical', minHeight: 110 }} {...register('description')} />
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

          <hr className="section-divider" />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', marginBottom: 12 }}>
              <div>
                <p className="detail-field-label" style={{ marginBottom: 4 }}>
                  Anexos
                </p>
                <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.82rem' }}>
                  Os anexos existentes seguem na OS; os novos arquivos abaixo serão adicionados no salvamento.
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
            <div style={{ display: 'grid', gap: 12 }}>
              {serviceOrderQuery.data.attachments.length > 0 ? (
                <div style={{ display: 'grid', gap: 8 }}>
                  <p className="detail-field-label" style={{ margin: 0 }}>
                    Anexos já cadastrados
                  </p>
                  {serviceOrderQuery.data.attachments.map((attachment) => (
                    <div
                      key={attachment.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 12,
                        padding: 12,
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 14
                      }}
                    >
                      <div>
                        <strong>{attachment.originalFileName}</strong>
                        <p style={{ margin: '4px 0 0', color: 'var(--text-soft)', fontSize: '0.78rem' }}>
                          {attachment.category} • {formatAttachmentSize(attachment.sizeBytes ?? 0)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}

              <div style={{ display: 'grid', gap: 8 }}>
                <p className="detail-field-label" style={{ margin: 0 }}>
                  Novos anexos
                </p>
                {attachmentDrafts.length === 0 ? (
                  <div className="empty-state" style={{ padding: '14px 16px' }}>
                    Nenhum arquivo adicionado para esta edição.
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
                        <Button type="button" variant="secondary" size="sm" onClick={() => void handleRemoveAttachment(attachment)}>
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
          </div>

          {attachmentHasPending ? <Alert variant="info" message="Aguarde o envio dos anexos antes de salvar a OS." /> : null}
          {attachmentHasErrors ? (
            <Alert
              variant="warning"
              message="Existe pelo menos um anexo com falha de upload. Remova ou tente novamente antes de salvar."
            />
          ) : null}

          <div className="inline-form">
            <Input
              label="Cidade/UF"
              value={dynamicValues.operationCity ?? ''}
              onChange={(event) => setDynamicValues((current) => ({ ...current, operationCity: event.target.value }))}
            />
            <Input
              label="Local de execucao"
              value={dynamicValues.operationLocation ?? ''}
              onChange={(event) => setDynamicValues((current) => ({ ...current, operationLocation: event.target.value }))}
            />
          </div>

          <div className="inline-form">
            <Input
              label="Responsavel interno"
              value={dynamicValues.internalResponsible ?? ''}
              onChange={(event) => setDynamicValues((current) => ({ ...current, internalResponsible: event.target.value }))}
            />
            <Input
              label="Aprovador do cliente"
              value={dynamicValues.clientApprover ?? ''}
              onChange={(event) => setDynamicValues((current) => ({ ...current, clientApprover: event.target.value }))}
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
                value={dynamicValues.internalNotes ?? ''}
                onChange={(event) => setDynamicValues((current) => ({ ...current, internalNotes: event.target.value }))}
              />
            </div>
            <div className="field">
              <label>Observacoes para o cliente</label>
              <textarea
                rows={4}
                value={dynamicValues.customerNotes ?? ''}
                onChange={(event) => setDynamicValues((current) => ({ ...current, customerNotes: event.target.value }))}
              />
            </div>
          </div>

          {updateMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(updateMutation.error)} /> : null}

          <div className="form-actions">
            <Button variant="secondary" onClick={() => void navigate(-1)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={updateMutation.isPending || attachmentHasPending || attachmentHasErrors}>
              {updateMutation.isPending ? 'Salvando...' : 'Salvar alterações'}
            </Button>
          </div>
        </form>
      </Card>
    </section>
  );
}
