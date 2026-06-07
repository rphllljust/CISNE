import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';

import { useClients } from '@/features/clients/api/clients.api';
import { useCreateAsset } from '@/features/assets/api/assets.api';
import { useSuppliers } from '@/features/suppliers/api/suppliers.api';
import { useUsers } from '@/features/users/api/users.api';
import { AssetForm, type AssetFormSubmitPayload } from '@/features/assets/ui/asset-form';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Breadcrumbs, Button, PageHeader, Skeleton } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

export function AssetNewPage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);
  const suppliersQuery = useSuppliers({ page: 1, limit: 200, active: true });
  const clientsQuery = useClients({ page: 1, limit: 200, active: true });
  const usersQuery = useUsers({ page: 1, limit: 200, status: 'ACTIVE' });
  const createAsset = useCreateAsset();

  const createMutation = useMutation({
    mutationFn: async (payload: AssetFormSubmitPayload) => createAsset.mutateAsync(payload),
    onSuccess: async (asset) => {
      await queryClient.invalidateQueries({ queryKey: ['assets'] });
      pushToast({ type: 'success', message: `Ativo ${asset.name} criado com sucesso.` });
      void navigate(`${appRoutes.assets}/${asset.id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (suppliersQuery.isLoading || clientsQuery.isLoading || usersQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={540} />
      </section>
    );
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operações"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Ativos', to: appRoutes.assets },
              { label: 'Novo ativo' }
            ]}
          />
        }
        title="Novo ativo"
        subtitle="Cadastre o equipamento com vínculo operacional, identificação e dados patrimoniais."
        actions={
          <Button variant="secondary" onClick={() => void navigate(appRoutes.assets)}>
            Voltar
          </Button>
        }
      />

      <AssetForm
        title="Cadastro de ativo"
        subtitle="Use as abas para organizar identificação, patrimônio e vínculos do equipamento."
        submitLabel="Criar ativo"
        isSubmitting={createMutation.isPending}
        errorMessage={createMutation.isError ? getApiErrorMessage(createMutation.error) : undefined}
        supplierOptions={(suppliersQuery.data?.items ?? []).map((supplier) => ({ value: supplier.id, label: supplier.name }))}
        clientOptions={(clientsQuery.data?.items ?? []).map((client) => ({ value: client.id, label: client.name }))}
        technicianOptions={(usersQuery.data?.items ?? []).map((user) => ({ value: user.id, label: user.fullName }))}
        onSubmit={(values) => createMutation.mutate(values)}
        onCancel={() => void navigate(appRoutes.assets)}
      />
    </section>
  );
}
