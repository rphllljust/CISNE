import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { Asset, AssetCondition, AssetStatus } from '../api/assets.api';
import { assetCategoryOptions, assetConditionLabel, assetStatusLabel } from './asset-metadata';
import { Button, Card, Input, Select, StatusBadge } from '@/shared/ui';

const assetFormSchema = z.object({
  code: z.string().min(2, 'Informe o codigo patrimonial.'),
  name: z.string().min(2, 'Informe o nome do ativo.'),
  category: z.string().min(2, 'Selecione uma categoria.'),
  description: z.string().optional(),
  serialNumber: z.string().optional(),
  brand: z.string().optional(),
  model: z.string().optional(),
  status: z.enum(['IN_STOCK', 'IN_USE', 'MAINTENANCE', 'RETIRED', 'DISPOSED']).default('IN_STOCK'),
  condition: z.enum(['NEW', 'GOOD', 'FAIR', 'POOR', 'DAMAGED']).default('GOOD'),
  location: z.string().optional(),
  acquisitionDate: z.string().optional(),
  acquisitionCost: z.string().optional(),
  warrantyUntil: z.string().optional(),
  depreciationEndDate: z.string().optional(),
  supplierId: z.string().optional(),
  clientId: z.string().optional(),
  contractId: z.string().optional(),
  assignedTeamId: z.string().optional(),
  assignedTechnicianId: z.string().optional(),
  nextPreventiveAt: z.string().optional(),
  active: z.boolean().default(true),
  notes: z.string().optional()
});

export type AssetFormValues = z.input<typeof assetFormSchema>;

export interface AssetFormSubmitPayload {
  code: string;
  name: string;
  category: string;
  description?: string;
  serialNumber?: string;
  brand?: string;
  model?: string;
  status?: AssetStatus;
  condition?: AssetCondition;
  location?: string;
  acquisitionDate?: string;
  acquisitionCost?: number;
  warrantyUntil?: string;
  depreciationEndDate?: string;
  supplierId?: string;
  clientId?: string;
  contractId?: string;
  assignedTeamId?: string;
  assignedTechnicianId?: string;
  nextPreventiveAt?: string;
  active?: boolean;
  notes?: string;
}

interface OptionItem {
  value: string;
  label: string;
}

interface AssetFormProps {
  title: string;
  subtitle?: string;
  submitLabel: string;
  defaultValues?: Partial<AssetFormValues>;
  asset?: Asset;
  supplierOptions?: OptionItem[];
  clientOptions?: OptionItem[];
  technicianOptions?: OptionItem[];
  errorMessage?: string;
  isSubmitting?: boolean;
  onSubmit: (values: AssetFormSubmitPayload) => void;
  onCancel: () => void;
}

function toInputDate(value?: string): string {
  if (!value) {
    return '';
  }
  return value.slice(0, 16);
}

function toNumberValue(value?: string): number | undefined {
  if (!value) {
    return undefined;
  }
  const parsed = Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toPayload(values: AssetFormValues): AssetFormSubmitPayload {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    category: values.category,
    description: values.description?.trim() || undefined,
    serialNumber: values.serialNumber?.trim() || undefined,
    brand: values.brand?.trim() || undefined,
    model: values.model?.trim() || undefined,
    status: values.status as AssetStatus,
    condition: values.condition as AssetCondition,
    location: values.location?.trim() || undefined,
    acquisitionDate: values.acquisitionDate || undefined,
    acquisitionCost: toNumberValue(values.acquisitionCost),
    warrantyUntil: values.warrantyUntil || undefined,
    depreciationEndDate: values.depreciationEndDate || undefined,
    supplierId: values.supplierId || undefined,
    clientId: values.clientId || undefined,
    contractId: values.contractId?.trim() || undefined,
    assignedTeamId: values.assignedTeamId?.trim() || undefined,
    assignedTechnicianId: values.assignedTechnicianId || undefined,
    nextPreventiveAt: values.nextPreventiveAt || undefined,
    active: values.active,
    notes: values.notes?.trim() || undefined
  };
}

export function AssetForm({
  title,
  subtitle,
  submitLabel,
  defaultValues,
  asset,
  supplierOptions = [],
  clientOptions = [],
  technicianOptions = [],
  errorMessage,
  isSubmitting = false,
  onSubmit,
  onCancel
}: AssetFormProps): React.JSX.Element {
  const [section, setSection] = useState<'geral' | 'tecnica' | 'patrimonial' | 'vinculos' | 'operacao'>('geral');

  const mergedDefaults = useMemo(
    () => ({
      code: defaultValues?.code ?? asset?.code ?? '',
      name: defaultValues?.name ?? asset?.name ?? '',
      category: defaultValues?.category ?? asset?.category ?? '',
      description: defaultValues?.description ?? asset?.description ?? '',
      serialNumber: defaultValues?.serialNumber ?? asset?.serialNumber ?? '',
      brand: defaultValues?.brand ?? asset?.brand ?? '',
      model: defaultValues?.model ?? asset?.model ?? '',
      status: defaultValues?.status ?? asset?.status ?? 'IN_STOCK',
      condition: defaultValues?.condition ?? asset?.condition ?? 'GOOD',
      location: defaultValues?.location ?? asset?.location ?? '',
      acquisitionDate: defaultValues?.acquisitionDate ?? toInputDate(asset?.acquisitionDate) ?? '',
      acquisitionCost: defaultValues?.acquisitionCost ?? (asset?.acquisitionCost != null ? String(asset.acquisitionCost) : ''),
      warrantyUntil: defaultValues?.warrantyUntil ?? toInputDate(asset?.warrantyUntil) ?? '',
      depreciationEndDate: defaultValues?.depreciationEndDate ?? toInputDate(asset?.depreciationEndDate) ?? '',
      supplierId: defaultValues?.supplierId ?? asset?.supplierId ?? '',
      clientId: defaultValues?.clientId ?? asset?.clientId ?? '',
      contractId: defaultValues?.contractId ?? asset?.contractId ?? '',
      assignedTeamId: defaultValues?.assignedTeamId ?? asset?.assignedTeamId ?? '',
      assignedTechnicianId: defaultValues?.assignedTechnicianId ?? asset?.assignedTechnicianId ?? '',
      nextPreventiveAt: defaultValues?.nextPreventiveAt ?? toInputDate(asset?.nextPreventiveAt) ?? '',
      active: defaultValues?.active ?? asset?.active ?? true,
      notes: defaultValues?.notes ?? asset?.notes ?? ''
    }),
    [asset, defaultValues]
  );

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors }
  } = useForm<AssetFormValues>({
    resolver: zodResolver(assetFormSchema),
    defaultValues: mergedDefaults as AssetFormValues
  });

  useEffect(() => {
    reset(mergedDefaults);
  }, [mergedDefaults, reset]);

  const status = watch('status');
  const condition = watch('condition');

  return (
    <Card>
      <div style={{ display: 'grid', gap: '0.35rem', marginBottom: '1.25rem' }}>
        <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>{title}</h2>
        {subtitle ? <p style={{ margin: 0, color: 'var(--text-soft)' }}>{subtitle}</p> : null}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', padding: '4px', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', background: 'var(--surface-soft)', marginBottom: '1rem' }}>
        {[
          ['geral', 'Dados gerais'],
          ['tecnica', 'Identificacao tecnica'],
          ['patrimonial', 'Dados patrimoniais'],
          ['vinculos', 'Vinculos'],
          ['operacao', 'Observacoes']
        ].map(([value, label]) => (
          <Button
            key={value}
            variant="ghost"
            size="sm"
            onClick={() => setSection(value as typeof section)}
            type="button"
            style={{
              borderRadius: '999px',
              borderColor: section === value ? 'var(--border)' : 'transparent',
              background: section === value ? 'var(--surface)' : 'transparent',
              color: section === value ? 'var(--primary)' : 'var(--text-soft)',
              boxShadow: 'none'
            }}
          >
            {label}
          </Button>
        ))}
      </div>

      <form
        className="page-grid"
        onSubmit={(event) => {
          void handleSubmit((values) => onSubmit(toPayload(values as AssetFormValues)))(event);
        }}
      >
        {section === 'geral' ? (
          <div className="inline-form">
            <Input label="Codigo patrimonial *" error={errors.code?.message} {...register('code')} />
            <Input label="Nome do ativo *" error={errors.name?.message} {...register('name')} />
            <Select
              label="Categoria *"
              error={errors.category?.message}
              options={[{ value: '', label: 'Selecione...' }, ...assetCategoryOptions]}
              {...register('category')}
            />
            <Select
              label="Status"
              error={errors.status?.message}
              options={[
                { value: 'IN_STOCK', label: assetStatusLabel.IN_STOCK },
                { value: 'IN_USE', label: assetStatusLabel.IN_USE },
                { value: 'MAINTENANCE', label: assetStatusLabel.MAINTENANCE },
                { value: 'RETIRED', label: assetStatusLabel.RETIRED },
                { value: 'DISPOSED', label: assetStatusLabel.DISPOSED }
              ]}
              {...register('status')}
            />
          </div>
        ) : null}

        {section === 'tecnica' ? (
          <div className="inline-form">
            <Input label="Marca" {...register('brand')} />
            <Input label="Modelo" {...register('model')} />
            <Input label="Numero de serie" {...register('serialNumber')} />
            <Input label="Localizacao atual" {...register('location')} />
          </div>
        ) : null}

        {section === 'patrimonial' ? (
          <div className="inline-form">
            <Input label="Data de aquisicao" type="datetime-local" {...register('acquisitionDate')} />
            <Input label="Valor de aquisicao" type="number" step="0.01" min="0" {...register('acquisitionCost')} />
            <Input label="Garantia ate" type="datetime-local" {...register('warrantyUntil')} />
            <Input label="Vida util estimada ate" type="datetime-local" {...register('depreciationEndDate')} />
            <Select
              label="Condicao"
              error={errors.condition?.message}
              options={[
                { value: 'NEW', label: assetConditionLabel.NEW },
                { value: 'GOOD', label: assetConditionLabel.GOOD },
                { value: 'FAIR', label: assetConditionLabel.FAIR },
                { value: 'POOR', label: assetConditionLabel.POOR },
                { value: 'DAMAGED', label: assetConditionLabel.DAMAGED }
              ]}
              {...register('condition')}
            />
            <div style={{ display: 'grid', gap: '0.4rem' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Pre-visualizacao</span>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <StatusBadge
                  label={assetStatusLabel[status as AssetStatus] ?? status}
                  tone={status === 'MAINTENANCE' ? 'orange' : status === 'DISPOSED' ? 'red' : status === 'RETIRED' ? 'gray' : 'green'}
                />
                <StatusBadge
                  label={assetConditionLabel[condition as AssetCondition] ?? condition}
                  tone={condition === 'POOR' || condition === 'DAMAGED' ? 'red' : condition === 'FAIR' ? 'orange' : 'green'}
                />
              </div>
            </div>
          </div>
        ) : null}

        {section === 'vinculos' ? (
          <div className="inline-form">
            <Select
              label="Fornecedor"
              options={[{ value: '', label: 'Nenhum' }, ...supplierOptions]}
              {...register('supplierId')}
            />
            <Select
              label="Cliente"
              options={[{ value: '', label: 'Nenhum' }, ...clientOptions]}
              {...register('clientId')}
            />
            <Select
              label="Responsavel tecnico"
              options={[{ value: '', label: 'Nenhum' }, ...technicianOptions]}
              {...register('assignedTechnicianId')}
            />
            <Input label="Equipe / setor" {...register('assignedTeamId')} />
            <Input label="Contrato / vinculo operacional" {...register('contractId')} />
            <Select
              label="Ativo"
              options={[
                { value: 'true', label: 'Sim' },
                { value: 'false', label: 'Nao' }
              ]}
              {...register('active', { setValueAs: (value) => value === 'true' })}
            />
          </div>
        ) : null}

        {section === 'operacao' ? (
          <div style={{ display: 'grid', gap: '1rem' }}>
            <Input label="Proxima manutencao preventiva" type="datetime-local" {...register('nextPreventiveAt')} />
            <div>
              <label htmlFor="description" style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Descricao
              </label>
              <textarea
                id="description"
                rows={4}
                {...register('description')}
                style={{
                  width: '100%',
                  minHeight: 120,
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  fontFamily: 'inherit'
                }}
              />
            </div>
            <div>
              <label htmlFor="notes" style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>
                Observacoes
              </label>
              <textarea
                id="notes"
                rows={4}
                {...register('notes')}
                style={{
                  width: '100%',
                  minHeight: 120,
                  padding: '0.75rem',
                  borderRadius: '0.5rem',
                  border: '1px solid var(--border)',
                  background: 'var(--surface)',
                  color: 'var(--text)',
                  fontFamily: 'inherit'
                }}
              />
            </div>
          </div>
        ) : null}

        {errorMessage ? <p style={{ margin: 0, color: 'var(--danger)', fontSize: '0.875rem' }}>{errorMessage}</p> : null}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button type="button" variant="secondary" onClick={onCancel} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
