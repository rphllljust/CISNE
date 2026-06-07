import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useCreateSupplier, type CreateSupplierInput } from '@/features/suppliers/api/suppliers.api';
import { SupplierForm, type SupplierFormValues } from '@/features/suppliers/ui/supplier-form';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Breadcrumbs, Button, PageHeader } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

function buildPayload(values: SupplierFormValues): CreateSupplierInput {
  return {
    name: values.name.trim(),
    legalName: values.legalName?.trim() || undefined,
    taxId: values.taxId.trim(),
    email: values.email?.trim() || undefined,
    phone: values.phone?.trim() || undefined,
    contactName: values.contactName?.trim() || undefined,
    notes: values.notes?.trim() || undefined,
    active: values.active
  };
}

export function SupplierNewPage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);
  const createSupplier = useCreateSupplier();

  const createMutation = useMutation({
    mutationFn: async (payload: SupplierFormValues) => createSupplier.mutateAsync(buildPayload(payload)),
    onSuccess: async (supplier) => {
      await queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      pushToast({ type: 'success', message: `Fornecedor ${supplier.name} criado com sucesso.` });
      void navigate(`${appRoutes.suppliers}/${supplier.id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Procurement"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Fornecedores', to: appRoutes.suppliers },
              { label: 'Novo fornecedor' }
            ]}
          />
        }
        title="Novo fornecedor"
        subtitle="Cadastre parceiros, prestadores e fornecedores com rastreabilidade."
        actions={
          <Button variant="secondary" onClick={() => void navigate(appRoutes.suppliers)}>
            Voltar
          </Button>
        }
      />

      <SupplierForm
        title="Dados do fornecedor"
        subtitle="Preencha os dados cadastrais principais do fornecedor."
        submitLabel="Criar fornecedor"
        errorMessage={createMutation.isError ? getApiErrorMessage(createMutation.error) : undefined}
        isSubmitting={createMutation.isPending}
        onSubmit={(values) => createMutation.mutate(values)}
        onCancel={() => void navigate(appRoutes.suppliers)}
      />
    </section>
  );
}
