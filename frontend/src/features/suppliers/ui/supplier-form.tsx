import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { useUsers } from '@/features/users/api/users.api';
import type { Supplier } from '../api/suppliers.api';
import { Button, Card, Input, Select } from '@/shared/ui';

const supplierStatusOptions = [
  'ACTIVE',
  'INACTIVE',
  'BLOCKED',
  'UNDER_REVIEW',
  'PENDING_DOCUMENTS',
  'CONTRACT_EXPIRED',
  'HOMOLOGATED',
  'NOT_HOMOLOGATED'
] as const;

const supplierFormSchema = z.object({
  personType: z.string().optional(),
  name: z.string().min(2, 'Informe a razao social ou nome.'),
  legalName: z.string().optional(),
  taxId: z.string().min(11, 'Informe o CPF ou CNPJ.'),
  category: z.string().optional(),
  supplierType: z.string().optional(),
  municipalRegistration: z.string().optional(),
  stateRegistration: z.string().optional(),
  status: z.enum(supplierStatusOptions),
  email: z.string().email('Informe um e-mail valido.').optional().or(z.literal('')),
  phone: z.string().optional(),
  contactName: z.string().optional(),
  responsibleInternalId: z.string().optional(),
  zipCode: z.string().optional(),
  street: z.string().optional(),
  number: z.string().optional(),
  complement: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  country: z.string().optional(),
  reference: z.string().optional(),
  taxRegime: z.string().optional(),
  mainCnae: z.string().optional(),
  serviceDescription: z.string().optional(),
  withholdIss: z.boolean().optional(),
  withholdInss: z.boolean().optional(),
  withholdIrrf: z.boolean().optional(),
  withholdPis: z.boolean().optional(),
  withholdCofins: z.boolean().optional(),
  withholdCsll: z.boolean().optional(),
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
  personType: 'PJ',
  name: '',
  legalName: '',
  taxId: '',
  category: '',
  supplierType: '',
  municipalRegistration: '',
  stateRegistration: '',
  status: 'ACTIVE',
  email: '',
  phone: '',
  contactName: '',
  responsibleInternalId: '',
  zipCode: '',
  street: '',
  number: '',
  complement: '',
  district: '',
  city: '',
  state: '',
  country: 'Brasil',
  reference: '',
  taxRegime: '',
  mainCnae: '',
  serviceDescription: '',
  withholdIss: false,
  withholdInss: false,
  withholdIrrf: false,
  withholdPis: false,
  withholdCofins: false,
  withholdCsll: false,
  active: true,
  notes: ''
};

function SectionTitle({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text)' }}>{children}</h4>;
}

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
  const responsibleUsers = useUsers({ page: 1, limit: 100 });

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
      personType: defaultValues?.personType ?? supplier?.personType ?? 'PJ',
      name: defaultValues?.name ?? supplier?.name ?? '',
      legalName: defaultValues?.legalName ?? supplier?.legalName ?? '',
      taxId: defaultValues?.taxId ?? supplier?.taxId ?? '',
      category: defaultValues?.category ?? supplier?.category ?? '',
      supplierType: defaultValues?.supplierType ?? supplier?.supplierType ?? '',
      municipalRegistration: defaultValues?.municipalRegistration ?? supplier?.municipalRegistration ?? '',
      stateRegistration: defaultValues?.stateRegistration ?? supplier?.stateRegistration ?? '',
      status: defaultValues?.status ?? supplier?.status ?? 'ACTIVE',
      email: defaultValues?.email ?? supplier?.email ?? '',
      phone: defaultValues?.phone ?? supplier?.phone ?? '',
      contactName: defaultValues?.contactName ?? supplier?.contactName ?? '',
      responsibleInternalId: defaultValues?.responsibleInternalId ?? supplier?.responsibleInternalId ?? '',
      zipCode: defaultValues?.zipCode ?? supplier?.zipCode ?? '',
      street: defaultValues?.street ?? supplier?.street ?? '',
      number: defaultValues?.number ?? supplier?.number ?? '',
      complement: defaultValues?.complement ?? supplier?.complement ?? '',
      district: defaultValues?.district ?? supplier?.district ?? '',
      city: defaultValues?.city ?? supplier?.city ?? '',
      state: defaultValues?.state ?? supplier?.state ?? '',
      country: defaultValues?.country ?? supplier?.country ?? 'Brasil',
      reference: defaultValues?.reference ?? supplier?.reference ?? '',
      taxRegime: defaultValues?.taxRegime ?? supplier?.taxRegime ?? '',
      mainCnae: defaultValues?.mainCnae ?? supplier?.mainCnae ?? '',
      serviceDescription: defaultValues?.serviceDescription ?? supplier?.serviceDescription ?? '',
      withholdIss: defaultValues?.withholdIss ?? supplier?.withholdIss ?? false,
      withholdInss: defaultValues?.withholdInss ?? supplier?.withholdInss ?? false,
      withholdIrrf: defaultValues?.withholdIrrf ?? supplier?.withholdIrrf ?? false,
      withholdPis: defaultValues?.withholdPis ?? supplier?.withholdPis ?? false,
      withholdCofins: defaultValues?.withholdCofins ?? supplier?.withholdCofins ?? false,
      withholdCsll: defaultValues?.withholdCsll ?? supplier?.withholdCsll ?? false,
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
        <div className="page-grid" style={{ gap: '1rem' }}>
          <div style={{ display: 'grid', gap: '1rem' }}>
            <SectionTitle>Dados gerais</SectionTitle>
            <div className="inline-form">
              <Select
                label="Tipo de pessoa"
                options={[
                  { value: 'PJ', label: 'Pessoa juridica' },
                  { value: 'PF', label: 'Pessoa fisica' }
                ]}
                {...register('personType')}
              />
              <Select
                label="Status"
                options={supplierStatusOptions.map((value) => ({
                  value,
                  label:
                    value === 'ACTIVE'
                      ? 'Ativo'
                      : value === 'INACTIVE'
                        ? 'Inativo'
                        : value === 'BLOCKED'
                          ? 'Bloqueado'
                          : value === 'UNDER_REVIEW'
                            ? 'Em analise'
                            : value === 'PENDING_DOCUMENTS'
                              ? 'Pendente documentos'
                              : value === 'CONTRACT_EXPIRED'
                                ? 'Contrato vencido'
                                : value === 'HOMOLOGATED'
                                  ? 'Homologado'
                                  : 'Nao homologado'
                }))}
                {...register('status')}
              />
              <Select
                label="Ativo"
                options={[
                  { value: 'true', label: 'Ativo' },
                  { value: 'false', label: 'Inativo' }
                ]}
                {...register('active', {
                  setValueAs: (value) => value === 'true'
                })}
              />
            </div>

            <div className="inline-form">
              <Input label="Razao social / Nome fantasia *" error={errors.name?.message} {...register('name')} />
              <Input label="Nome fantasia" {...register('legalName')} />
              <Input label="CPF/CNPJ *" error={errors.taxId?.message} {...register('taxId')} />
            </div>

            <div className="inline-form">
              <Input label="Categoria" {...register('category')} />
              <Input label="Tipo de fornecedor" {...register('supplierType')} />
            </div>

            <div className="inline-form">
              <Input label="Inscricao municipal" {...register('municipalRegistration')} />
              <Input label="Inscricao estadual" {...register('stateRegistration')} />
              <Select
                label="Responsavel cadastrado"
                options={[
                  { value: '', label: 'Nao informado' },
                  ...(responsibleUsers.data?.items ?? []).map((user) => ({ value: user.id, label: user.fullName }))
                ]}
                {...register('responsibleInternalId')}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gap: '1rem' }}>
            <SectionTitle>Contato e observacoes</SectionTitle>
          <div className="inline-form">
            <Input label="Contato principal" {...register('contactName')} />
            <Input label="E-mail" error={errors.email?.message} {...register('email')} />
            <Input label="Telefone" {...register('phone')} />
          </div>

          <div className="field">
            <label>Observacoes</label>
            <textarea rows={4} placeholder="Contexto comercial, restricoes, observacoes operacionais..." {...register('notes')} />
          </div>
        </div>
        </div>

        <div style={{ display: 'grid', gap: '1rem' }}>
          <SectionTitle>Endereco</SectionTitle>
          <div className="inline-form">
            <Input label="CEP" {...register('zipCode')} />
            <Input label="Rua / Logradouro" {...register('street')} />
            <Input label="Numero" {...register('number')} />
          </div>
          <div className="inline-form">
            <Input label="Complemento" {...register('complement')} />
            <Input label="Bairro" {...register('district')} />
            <Input label="Cidade" {...register('city')} />
          </div>
          <div className="inline-form">
            <Input label="UF" {...register('state')} />
            <Input label="Referência" {...register('reference')} />
            <Input label="Pais" {...register('country')} />
          </div>
        </div>

        <div style={{ display: 'grid', gap: '1rem' }}>
          <SectionTitle>Dados fiscais</SectionTitle>
          <div className="inline-form">
            <Input label="Regime tributario" {...register('taxRegime')} />
            <Input label="CNAE principal" {...register('mainCnae')} />
            <Input label="Servico/produto fornecido" {...register('serviceDescription')} />
          </div>
          <div className="inline-form">
            <Select
              label="Retem ISS?"
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
              {...register('withholdIss', {
                setValueAs: (value) => value === 'true'
              })}
            />
            <Select
              label="Retem INSS?"
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
              {...register('withholdInss', {
                setValueAs: (value) => value === 'true'
              })}
            />
            <Select
              label="Retem IRRF?"
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
              {...register('withholdIrrf', {
                setValueAs: (value) => value === 'true'
              })}
            />
          </div>
          <div className="inline-form">
            <Select
              label="Retem PIS?"
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
              {...register('withholdPis', {
                setValueAs: (value) => value === 'true'
              })}
            />
            <Select
              label="Retem COFINS?"
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
              {...register('withholdCofins', {
                setValueAs: (value) => value === 'true'
              })}
            />
            <Select
              label="Retem CSLL?"
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
              {...register('withholdCsll', {
                setValueAs: (value) => value === 'true'
              })}
            />
          </div>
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
