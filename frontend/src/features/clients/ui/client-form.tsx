import { useEffect } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button, Card, Input, Select } from '@/shared/ui';

const stateOptions = [
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO'
] as const;

const clientFormSchema = z.object({
  type: z.enum(['INDIVIDUAL', 'BUSINESS']),
  name: z.string().min(2, 'Informe o nome do cliente.'),
  legalName: z.string().optional(),
  taxId: z.string().min(5, 'Informe o CPF/CNPJ.'),
  email: z.string().email('Informe um e-mail valido.').optional().or(z.literal('')),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  contactName: z.string().optional(),
  notes: z.string().optional(),
  active: z.boolean(),
  addressLabel: z.string().optional(),
  street: z.string().min(2, 'Informe a rua.'),
  number: z.string().min(1, 'Informe o numero.'),
  complement: z.string().optional(),
  district: z.string().min(2, 'Informe o bairro.'),
  city: z.string().min(2, 'Informe a cidade.'),
  state: z.enum(stateOptions),
  zipCode: z.string().min(5, 'Informe o CEP.'),
  isPrimary: z.boolean()
});

export type ClientFormValues = z.infer<typeof clientFormSchema>;

export interface ClientFormProps {
  title: string;
  subtitle?: string;
  defaultValues?: Partial<ClientFormValues>;
  submitLabel: string;
  cancelLabel?: string;
  isSubmitting?: boolean;
  errorMessage?: string;
  onSubmit: (values: ClientFormValues) => void | Promise<void>;
  onCancel: () => void;
}

const defaultClientValues: ClientFormValues = {
  type: 'BUSINESS',
  name: '',
  legalName: '',
  taxId: '',
  email: '',
  phone: '',
  mobile: '',
  contactName: '',
  notes: '',
  active: true,
  addressLabel: 'Principal',
  street: '',
  number: '',
  complement: '',
  district: '',
  city: '',
  state: 'SP',
  zipCode: '',
  isPrimary: true
};

export function ClientForm({
  title,
  subtitle,
  defaultValues,
  submitLabel,
  cancelLabel = 'Cancelar',
  isSubmitting = false,
  errorMessage,
  onSubmit,
  onCancel
}: ClientFormProps): React.JSX.Element {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ClientFormValues>({
    resolver: zodResolver(clientFormSchema),
    defaultValues: defaultClientValues
  });

  useEffect(() => {
    reset({
      ...defaultClientValues,
      ...defaultValues
    });
  }, [defaultValues, reset]);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    void handleSubmit((values) => {
      void onSubmit(values);
    })(event);
  };

  return (
    <Card title={title} subtitle={subtitle}>
      <form className="page-grid" onSubmit={handleFormSubmit}>
        <div className="inline-form">
          <Select
            label="Tipo de cliente"
            error={errors.type?.message}
            options={[
              { value: 'BUSINESS', label: 'Pessoa juridica' },
              { value: 'INDIVIDUAL', label: 'Pessoa fisica' }
            ]}
            {...register('type')}
          />
          <Select
            label="Status"
            error={errors.active?.message}
            options={[
              { value: 'true', label: 'Ativo' },
              { value: 'false', label: 'Inativo' }
            ]}
            {...register('active', {
              setValueAs: (value) => value === 'true'
            })}
          />
          <Input label="CPF/CNPJ" error={errors.taxId?.message} placeholder="Somente numeros ou formatado" {...register('taxId')} />
        </div>

        <div className="inline-form">
          <Input label="Razão social / Nome" error={errors.name?.message} placeholder="Nome principal do cliente" {...register('name')} />
          <Input label="Nome fantasia" placeholder="Opcional" {...register('legalName')} />
        </div>

        <div className="inline-form">
          <Input label="E-mail" error={errors.email?.message} placeholder="financeiro@cliente.com.br" {...register('email')} />
          <Input label="Telefone" placeholder="(00) 0000-0000" {...register('phone')} />
          <Input label="WhatsApp" placeholder="(00) 90000-0000" {...register('mobile')} />
        </div>

        <div className="inline-form">
          <Input label="Contato principal" placeholder="Nome do contato" {...register('contactName')} />
          <Input label="Rua" error={errors.street?.message} placeholder="Rua, avenida, estrada..." {...register('street')} />
        </div>

        <div className="inline-form">
          <Input label="Número" error={errors.number?.message} placeholder="100" {...register('number')} />
          <Input label="Complemento" placeholder="Sala, bloco, andar..." {...register('complement')} />
          <Input label="Bairro" error={errors.district?.message} placeholder="Centro" {...register('district')} />
        </div>

        <div className="inline-form">
          <Input label="Cidade" error={errors.city?.message} placeholder="São Paulo" {...register('city')} />
          <Select
            label="Estado"
            error={errors.state?.message}
            options={stateOptions.map((state) => ({ value: state, label: state }))}
            {...register('state')}
          />
          <Input label="CEP" error={errors.zipCode?.message} placeholder="00000-000" {...register('zipCode')} />
        </div>

        <div className="field">
          <label>Observações</label>
          <textarea rows={4} placeholder="Contexto comercial, restrições, observações operacionais..." {...register('notes')} />
        </div>

        <div className="field">
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <input type="checkbox" {...register('isPrimary')} />
            Endereço principal
          </label>
        </div>

        {errorMessage ? <p className="field-error">{errorMessage}</p> : null}

        <div className="form-actions">
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  );
}
