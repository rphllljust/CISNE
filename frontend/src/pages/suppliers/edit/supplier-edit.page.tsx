import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { useSupplierById, useUpdateSupplier, type Supplier } from '@/features/suppliers/api/suppliers.api';
import { SupplierForm, type SupplierFormValues } from '@/features/suppliers/ui/supplier-form';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Alert, Breadcrumbs, Button, PageHeader, Skeleton } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

function buildDefaults(supplier: Supplier): Partial<SupplierFormValues> {
  return {
    name: supplier.name,
    legalName: supplier.legalName ?? '',
    taxId: supplier.taxId,
    email: supplier.email ?? '',
    phone: supplier.phone ?? '',
    contactName: supplier.contactName ?? '',
    active: supplier.active,
    notes: supplier.notes ?? ''
  };
}

export function SupplierEditPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const supplierQuery = useSupplierById(id);
  const updateSupplier = useUpdateSupplier();
  const defaults = useMemo(() => (supplierQuery.data ? buildDefaults(supplierQuery.data) : undefined), [supplierQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async (values: SupplierFormValues) =>
      updateSupplier.mutateAsync({
        id,
        name: values.name.trim(),
        legalName: values.legalName?.trim() || undefined,
        taxId: values.taxId.trim(),
        email: values.email?.trim() || undefined,
        phone: values.phone?.trim() || undefined,
        contactName: values.contactName?.trim() || undefined,
        notes: values.notes?.trim() || undefined,
        active: values.active
      }),
    onSuccess: async (supplier) => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      await queryClient.invalidateQueries({ queryKey: ['suppliers', id] });
      pushToast({ type: 'success', message: `Fornecedor ${supplier.name} atualizado com sucesso.` });
      void navigate(`${appRoutes.suppliers}/${id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (supplierQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={500} />
      </section>
    );
  }

  if (supplierQuery.isError || !supplierQuery.data) {
    return (
      <section className="page-grid">
        <PageHeader title="Editar fornecedor" subtitle="Nao foi possivel carregar os dados do fornecedor." />
        <Alert
          variant="danger"
          message={getApiErrorMessage(supplierQuery.error)}
          action={
            <Button variant="secondary" onClick={() => void navigate(appRoutes.suppliers)}>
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
        eyebrow="Procurement"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Fornecedores', to: appRoutes.suppliers },
              { label: supplierQuery.data.name, to: `${appRoutes.suppliers}/${id}` },
              { label: 'Editar' }
            ]}
          />
        }
        title={`Editar ${supplierQuery.data.name}`}
        subtitle="Atualize o cadastro sem perder o historico operacional."
        actions={
          <Button variant="secondary" onClick={() => void navigate(`${appRoutes.suppliers}/${id}`)}>
            Voltar
          </Button>
        }
      />

      <SupplierForm
        title="Dados do fornecedor"
        subtitle="Altere os dados cadastrais mantendo a rastreabilidade."
        supplier={supplierQuery.data}
        defaultValues={defaults}
        submitLabel="Salvar alteracoes"
        errorMessage={updateMutation.isError ? getApiErrorMessage(updateMutation.error) : undefined}
        isSubmitting={updateMutation.isPending}
        onSubmit={(values) => updateMutation.mutate(values)}
        onCancel={() => void navigate(`${appRoutes.suppliers}/${id}`)}
      />
    </section>
  );
}
