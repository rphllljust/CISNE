import { useMemo } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';

import { useAssetById, useUpdateAsset, type Asset } from '@/features/assets/api/assets.api';
import { AssetForm, type AssetFormSubmitPayload, type AssetFormValues } from '@/features/assets/ui/asset-form';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Alert, Breadcrumbs, Button, PageHeader, Skeleton } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

function buildDefaults(asset: Asset): Partial<AssetFormValues> {
  return {
    code: asset.code,
    name: asset.name,
    category: asset.category,
    description: asset.description ?? '',
    serialNumber: asset.serialNumber ?? '',
    brand: asset.brand ?? '',
    model: asset.model ?? '',
    status: asset.status,
    condition: asset.condition,
    location: asset.location ?? '',
    acquisitionDate: asset.acquisitionDate ?? '',
    acquisitionCost: asset.acquisitionCost != null ? String(asset.acquisitionCost) : '',
    warrantyUntil: asset.warrantyUntil ?? '',
    depreciationEndDate: asset.depreciationEndDate ?? '',
    supplierId: asset.supplierId ?? '',
    clientId: asset.clientId ?? '',
    contractId: asset.contractId ?? '',
    assignedTeamId: asset.assignedTeamId ?? '',
    assignedTechnicianId: asset.assignedTechnicianId ?? '',
    nextPreventiveAt: asset.nextPreventiveAt ?? '',
    active: asset.active,
    notes: asset.notes ?? ''
  };
}

export function AssetEditPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);

  const assetQuery = useAssetById(id);
  const updateAsset = useUpdateAsset();
  const defaults = useMemo(
    () => (assetQuery.data ? buildDefaults(assetQuery.data) : undefined),
    [assetQuery.data]
  );

  const updateMutation = useMutation({
    mutationFn: async (payload: AssetFormSubmitPayload) =>
      updateAsset.mutateAsync({
        id,
        ...payload
      }),
    onSuccess: async (asset) => {
      await queryClient.invalidateQueries({ queryKey: ['assets'] });
      await queryClient.invalidateQueries({ queryKey: ['assets', id] });
      pushToast({ type: 'success', message: `Ativo ${asset.name} atualizado com sucesso.` });
      void navigate(`${appRoutes.assets}/${id}`);
    },
    onError: (error) => {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  });

  if (assetQuery.isLoading) {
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
        <PageHeader title="Editar ativo" subtitle="Nao foi possivel carregar os dados do ativo." />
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
        eyebrow="Operacoes"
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
        subtitle="Atualize o cadastro do ativo sem perder o historico registrado."
        actions={
          <Button variant="secondary" onClick={() => void navigate(`${appRoutes.assets}/${id}`)}>
            Voltar
          </Button>
        }
      />

      <AssetForm
        title="Dados do ativo"
        subtitle="Edite identificacao tecnica, patrimonio e vinculos operacionais."
        asset={assetQuery.data}
        defaultValues={defaults}
        submitLabel="Salvar alteracoes"
        errorMessage={updateMutation.isError ? getApiErrorMessage(updateMutation.error) : undefined}
        isSubmitting={updateMutation.isPending}
        onSubmit={(values) => updateMutation.mutate(values)}
        onCancel={() => void navigate(`${appRoutes.assets}/${id}`)}
      />
    </section>
  );
}
