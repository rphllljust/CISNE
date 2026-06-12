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
    personType: values.personType?.trim() || undefined,
    name: values.name.trim(),
    legalName: values.legalName?.trim() || undefined,
    taxId: values.taxId.trim(),
    category: values.category?.trim() || undefined,
    supplierType: values.supplierType?.trim() || undefined,
    municipalRegistration: values.municipalRegistration?.trim() || undefined,
    stateRegistration: values.stateRegistration?.trim() || undefined,
    status: values.status,
    email: values.email?.trim() || undefined,
    phone: values.phone?.trim() || undefined,
    contactName: values.contactName?.trim() || undefined,
    responsibleInternalId: values.responsibleInternalId?.trim() || undefined,
    zipCode: values.zipCode?.trim() || undefined,
    street: values.street?.trim() || undefined,
    number: values.number?.trim() || undefined,
    complement: values.complement?.trim() || undefined,
    district: values.district?.trim() || undefined,
    city: values.city?.trim() || undefined,
    state: values.state?.trim() || undefined,
    country: values.country?.trim() || undefined,
    reference: values.reference?.trim() || undefined,
    taxRegime: values.taxRegime?.trim() || undefined,
    mainCnae: values.mainCnae?.trim() || undefined,
    serviceDescription: values.serviceDescription?.trim() || undefined,
    withholdIss: values.withholdIss,
    withholdInss: values.withholdInss,
    withholdIrrf: values.withholdIrrf,
    withholdPis: values.withholdPis,
    withholdCofins: values.withholdCofins,
    withholdCsll: values.withholdCsll,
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
