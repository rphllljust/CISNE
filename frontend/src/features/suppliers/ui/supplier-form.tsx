import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import type { Supplier } from '../api/suppliers.api';
import { Button, Card, Input, Select } from '@/shared/ui';

const supplierFormSchema = z.object({
  name: z.string().min(2, 'Informe a razao social ou nome.'),
  legalName: z.string().optional(),
  taxId: z.string().min(11, 'Informe o CPF ou CNPJ.'),
  email: z.string().email('Informe um e-mail valido.').optional().or(z.literal('')),
  phone: z.string().optional(),
  contactName: z.string().optional(),
  active: z.boolean(),
  notes: z.string().optional()
});

export type SupplierFormValues = z.infer<typeof supplierFormSchema>;

export interface SupplierFormProps {
  title: string;
  subtitle?: string;
  submitLabel: string;
  defaultValues?: Partial<SupplierFormValues>;
  supplier?: Supplier;
  errorMessage?: string;
  isSubmitting?: boolean;
  onSubmit: (values: SupplierFormValues) => void | Promise<void>;
  onCancel: () => void;
}

const defaultSupplierValues: SupplierFormValues = {
  name: '',
  legalName: '',
  taxId: '',
  email: '',
  phone: '',
  contactName: '',
  active: true,
  notes: ''
};

export function SupplierForm({
  title,
  subtitle,
  submitLabel,
  defaultValues,
  supplier,
  errorMessage,
  isSubmitting = false,
  onSubmit,
  onCancel
}: SupplierFormProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<SupplierFormValues>({
    resolver: zodResolver(supplierFormSchema),
    defaultValues: defaultSupplierValues
  });

  useEffect(() => {
    reset({
      ...defaultSupplierValues,
      name: defaultValues?.name ?? supplier?.name ?? '',
      legalName: defaultValues?.legalName ?? supplier?.legalName ?? '',
      taxId: defaultValues?.taxId ?? supplier?.taxId ?? '',
      email: defaultValues?.email ?? supplier?.email ?? '',
      phone: defaultValues?.phone ?? supplier?.phone ?? '',
      contactName: defaultValues?.contactName ?? supplier?.contactName ?? '',
      active: defaultValues?.active ?? supplier?.active ?? true,
      notes: defaultValues?.notes ?? supplier?.notes ?? ''
    });
  }, [defaultValues, reset, supplier]);

  return (
    <Card title={title} subtitle={subtitle}>
      <form
        className="page-grid"
        onSubmit={(event) => {
          void handleSubmit((values) => onSubmit(values))(event);
        }}
      >
        <div className="inline-form">
          <Input label="Razao social / Nome fantasia *" error={errors.name?.message} {...register('name')} />
          <Input label="Nome fantasia" {...register('legalName')} />
        </div>

        <div className="inline-form">
          <Input label="CPF/CNPJ *" error={errors.taxId?.message} {...register('taxId')} />
          <Input label="E-mail" error={errors.email?.message} {...register('email')} />
          <Input label="Telefone" {...register('phone')} />
        </div>

        <div className="inline-form">
          <Input label="Contato principal" {...register('contactName')} />
          <Select
            label="Status"
            options={[
              { value: 'true', label: 'Ativo' },
              { value: 'false', label: 'Inativo' }
            ]}
            {...register('active', {
              setValueAs: (value) => value === 'true'
            })}
          />
        </div>

        <div className="field">
          <label>Observacoes</label>
          <textarea rows={4} placeholder="Contexto comercial, restricoes, observacoes operacionais..." {...register('notes')} />
        </div>

        {errorMessage ? <p className="field-error">{errorMessage}</p> : null}

        <div className="form-actions">
          <Button variant="secondary" onClick={onCancel} disabled={isSubmitting} type="button">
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
