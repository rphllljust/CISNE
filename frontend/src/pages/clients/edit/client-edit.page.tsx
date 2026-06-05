import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { useClientById, updateClient } from '@/features/clients/api/clients.api';
import type { ClientDetail } from '@/entities/client/types';
import { ClientForm, type ClientFormValues } from '@/features/clients/ui/client-form';
import { queryKeys } from '@/shared/constants/query-keys';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Alert, Breadcrumbs, Button, PageHeader, Skeleton } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

function buildDefaults(client: ClientDetail): Partial<ClientFormValues> {
  const primaryAddress = client.addresses.find((address) => address.isPrimary) ?? client.addresses[0];

  return {
    type: client.type,
    name: client.name,
    legalName: client.legalName ?? '',
    taxId: client.taxId,
    email: client.email ?? '',
    phone: client.phone ?? '',
    mobile: client.mobile ?? '',
    contactName: client.contactName ?? '',
    notes: client.notes ?? '',
    active: client.active,
    addressLabel: primaryAddress?.label ?? 'Principal',
    street: primaryAddress?.street ?? '',
    number: primaryAddress?.number ?? '',
    complement: primaryAddress?.complement ?? '',
    district: primaryAddress?.district ?? '',
    city: primaryAddress?.city ?? '',
    state: (primaryAddress?.state as ClientFormValues['state'] | undefined) ?? 'SP',
    zipCode: primaryAddress?.zipCode ?? '',
    isPrimary: primaryAddress?.isPrimary ?? true
  };
}

export function ClientEditPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const clientQuery = useClientById(id);
  const defaults = useMemo(() => (clientQuery.data ? buildDefaults(clientQuery.data) : undefined), [clientQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async (values: ClientFormValues) =>
      updateClient(id, {
        type: values.type,
        name: values.name.trim(),
        legalName: values.legalName?.trim() || undefined,
        taxId: values.taxId.trim(),
        email: values.email?.trim() || undefined,
        phone: values.phone?.trim() || undefined,
        mobile: values.mobile?.trim() || undefined,
        contactName: values.contactName?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
        active: values.active
      }),
    onSuccess: async (client) => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.clientById(id) });
      await queryClient.invalidateQueries({ queryKey: ['clients'] });
      pushToast({ type: 'success', message: `Cliente ${client.name} atualizado com sucesso.` });
      void navigate(`${appRoutes.clients}/${id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (clientQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={500} />
      </section>
    );
  }

  if (clientQuery.isError || !clientQuery.data) {
    return (
      <section className="page-grid">
        <PageHeader title="Editar cliente" subtitle="Nao foi possivel carregar os dados do cliente." />
        <Alert
          variant="danger"
          message={getApiErrorMessage(clientQuery.error)}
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
        eyebrow="CRM"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Clientes', to: appRoutes.clients },
              { label: clientQuery.data.name, to: `${appRoutes.clients}/${id}` },
              { label: 'Editar' }
            ]}
          />
        }
        title={`Editar ${clientQuery.data.name}`}
        subtitle="Atualize os dados principais e mantenha o cadastro consistente."
        actions={
          <Button variant="secondary" onClick={() => void navigate(`${appRoutes.clients}/${id}`)}>
            Voltar
          </Button>
        }
      />

      <ClientForm
        title="Dados do cliente"
        subtitle="Altere o cadastro sem perder o histórico já registrado."
        defaultValues={defaults}
        submitLabel="Salvar alterações"
        errorMessage={updateMutation.isError ? getApiErrorMessage(updateMutation.error) : undefined}
        isSubmitting={updateMutation.isPending}
        onSubmit={(values) => updateMutation.mutate(values)}
        onCancel={() => void navigate(`${appRoutes.clients}/${id}`)}
      />
    </section>
  );
}
