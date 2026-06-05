import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { createClient, type CreateClientInput } from '@/features/clients/api/clients.api';
import { ClientForm, type ClientFormValues } from '@/features/clients/ui/client-form';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Breadcrumbs, Button, PageHeader } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

function buildPayload(values: ClientFormValues): CreateClientInput {
  return {
    type: values.type,
    name: values.name.trim(),
    legalName: values.legalName?.trim() || undefined,
    taxId: values.taxId.trim(),
    email: values.email?.trim() || undefined,
    phone: values.phone?.trim() || undefined,
    mobile: values.mobile?.trim() || undefined,
    contactName: values.contactName?.trim() || undefined,
    notes: values.notes?.trim() || undefined,
    active: values.active,
    addresses: [
      {
        label: values.addressLabel?.trim() || 'Principal',
        street: values.street.trim(),
        number: values.number.trim(),
        complement: values.complement?.trim() || undefined,
        district: values.district.trim(),
        city: values.city.trim(),
        state: values.state,
        zipCode: values.zipCode.trim(),
        country: 'Brasil',
        isPrimary: values.isPrimary
      }
    ]
  };
}

export function ClientCreatePage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const createMutation = useMutation({
    mutationFn: async (values: ClientFormValues) => createClient(buildPayload(values)),
    onSuccess: async (client) => {
      await queryClient.invalidateQueries({ queryKey: ['clients'] });
      pushToast({ type: 'success', message: `Cliente ${client.name} criado com sucesso.` });
      void navigate(`${appRoutes.clients}/${client.id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="CRM"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Clientes', to: appRoutes.clients },
              { label: 'Novo cliente' }
            ]}
          />
        }
        title="Novo Cliente"
        subtitle="Cadastre clientes com contato, endereço principal e prontidão para operação."
        actions={
          <Button variant="secondary" onClick={() => void navigate(appRoutes.clients)}>
            Voltar
          </Button>
        }
      />

      <ClientForm
        title="Dados do cliente"
        subtitle="Preencha os dados cadastrais e o endereço principal."
        submitLabel="Criar cliente"
        errorMessage={createMutation.isError ? getApiErrorMessage(createMutation.error) : undefined}
        isSubmitting={createMutation.isPending}
        onSubmit={(values) => createMutation.mutate(values)}
        onCancel={() => void navigate(appRoutes.clients)}
      />
    </section>
  );
}
