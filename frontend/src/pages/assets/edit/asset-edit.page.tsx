import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { useAssetById, useUpdateAsset } from '@/features/assets/api/assets.api';
import { useClients } from '@/features/clients/api/clients.api';
import { useSuppliers } from '@/features/suppliers/api/suppliers.api';
import { useUsers } from '@/features/users/api/users.api';
import { AssetForm, type AssetFormSubmitPayload } from '@/features/assets/ui/asset-form';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Alert, Breadcrumbs, Button, PageHeader, Skeleton } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

export function AssetEditPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const assetQuery = useAssetById(id);
  const suppliersQuery = useSuppliers({ page: 1, limit: 200, active: true });
  const clientsQuery = useClients({ page: 1, limit: 200, active: true });
  const usersQuery = useUsers({ page: 1, limit: 200, status: 'ACTIVE' });
  const updateAsset = useUpdateAsset();

  const defaults = useMemo(
    () =>
      assetQuery.data
        ? {
            code: assetQuery.data.code,
            name: assetQuery.data.name,
            category: assetQuery.data.category,
            description: assetQuery.data.description ?? '',
            serialNumber: assetQuery.data.serialNumber ?? '',
            brand: assetQuery.data.manufacturer ?? '',
            model: assetQuery.data.model ?? '',
            status: assetQuery.data.status,
            condition: assetQuery.data.condition,
            location: assetQuery.data.location ?? '',
            acquisitionDate: assetQuery.data.acquisitionDate ?? '',
            acquisitionCost: assetQuery.data.acquisitionCost != null ? String(assetQuery.data.acquisitionCost) : '',
            warrantyUntil: assetQuery.data.warrantyUntil ?? '',
            depreciationEndDate: assetQuery.data.depreciationEndDate ?? '',
            supplierId: assetQuery.data.supplierId ?? '',
            clientId: assetQuery.data.clientId ?? '',
            contractId: assetQuery.data.contractId ?? '',
            assignedTeamId: assetQuery.data.assignedTeamId ?? '',
            assignedTechnicianId: assetQuery.data.assignedTechnicianId ?? '',
            nextPreventiveAt: assetQuery.data.nextPreventiveAt ?? assetQuery.data.nextMaintenanceAt ?? '',
            active: assetQuery.data.active,
            notes: assetQuery.data.notes ?? ''
          }
        : undefined,
    [assetQuery.data]
  );

  const updateMutation = useMutation({
    mutationFn: async (payload: AssetFormSubmitPayload) => updateAsset.mutateAsync({ id, ...payload }),
    onSuccess: async (asset) => {
      await queryClient.invalidateQueries({ queryKey: ['assets'] });
      pushToast({ type: 'success', message: `Ativo ${asset.name} atualizado com sucesso.` });
      void navigate(`${appRoutes.assets}/${id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (assetQuery.isLoading || suppliersQuery.isLoading || clientsQuery.isLoading || usersQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={540} />
      </section>
    );
  }

  if (assetQuery.isError || !assetQuery.data) {
    return (
      <section className="page-grid">
        <PageHeader title="Editar ativo" subtitle="Nao foi possivel carregar o ativo selecionado." />
        <Alert
          variant="danger"
          message={getApiErrorMessage(assetQuery.error)}
          action={
            <Button variant="secondary" onClick={() => void navigate(appRoutes.assets)}>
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
        eyebrow="Operações"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Ativos', to: appRoutes.assets },
              { label: assetQuery.data.name, to: `${appRoutes.assets}/${id}` },
              { label: 'Editar' }
            ]}
          />
        }
        title={`Editar ${assetQuery.data.name}`}
        subtitle="Atualize cadastro, vínculos e parâmetros operacionais sem perder o histórico."
        actions={
          <Button variant="secondary" onClick={() => void navigate(`${appRoutes.assets}/${id}`)}>
            Voltar
          </Button>
        }
      />

      <AssetForm
        title="Dados do ativo"
        subtitle="Altere cadastro, condições e vínculo operacional."
        asset={assetQuery.data}
        defaultValues={defaults}
        submitLabel="Salvar alterações"
        isSubmitting={updateMutation.isPending}
        errorMessage={updateMutation.isError ? getApiErrorMessage(updateMutation.error) : undefined}
        supplierOptions={(suppliersQuery.data?.items ?? []).map((supplier) => ({ value: supplier.id, label: supplier.name }))}
        clientOptions={(clientsQuery.data?.items ?? []).map((client) => ({ value: client.id, label: client.name }))}
        technicianOptions={(usersQuery.data?.items ?? []).map((user) => ({ value: user.id, label: user.fullName }))}
        onSubmit={(values) => updateMutation.mutate(values)}
        onCancel={() => void navigate(`${appRoutes.assets}/${id}`)}
      />
    </section>
  );
}
