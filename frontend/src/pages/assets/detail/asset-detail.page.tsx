import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  type CreateInventoryTransactionInput,
  type CreateMaintenanceInput,
  type InventoryTransactionType,
  type MaintenanceStatus,
  type MaintenanceType,
  useAssetById,
  useCreateInventoryTransaction,
  useCreateMaintenance,
  useDeleteAsset
} from '@/features/assets/api/assets.api';
import {
  assetConditionLabel,
  assetConditionTone,
  assetStatusLabel,
  assetStatusTone,
  inventoryTransactionLabel,
  inventoryTransactionTone,
  maintenanceStatusLabel,
  maintenanceStatusTone,
  maintenanceTypeLabel
} from '@/features/assets/ui/asset-metadata';
import { useAuditLogs } from '@/features/audit/api/audit.api';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  Modal,
  PageHeader,
  Skeleton,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

function formatCurrency(value: number | null | undefined): string {
  if (value == null) {
    return '-';
  }
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

type MaintenanceForm = Omit<CreateMaintenanceInput, 'assetId'>;
type InventoryForm = Omit<CreateInventoryTransactionInput, 'assetId'>;

export function AssetDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);

  const assetQuery = useAssetById(id);
  const maintenanceMutation = useCreateMaintenance();
  const inventoryMutation = useCreateInventoryTransaction();
  const deleteAssetMutation = useDeleteAsset();
  const auditQuery = useAuditLogs({ page: 1, limit: 20, resource: 'asset' });

  const [showMaintenance, setShowMaintenance] = useState(false);
  const [showInventory, setShowInventory] = useState(false);
  const [maintenanceForm, setMaintenanceForm] = useState<MaintenanceForm>({
    type: 'PREVENTIVE',
    status: 'SCHEDULED' as MaintenanceStatus,
    description: '',
    scheduledAt: '',
    startedAt: '',
    finishedAt: '',
    cost: undefined,
    notes: ''
  });
  const [inventoryForm, setInventoryForm] = useState<InventoryForm>({
    type: 'TRANSFER',
    quantity: 1,
    fromLocation: '',
    toLocation: '',
    reference: '',
    notes: '',
    occurredAt: ''
  });

  const asset = assetQuery.data;
  const nextMaintenanceDate = asset?.nextMaintenanceAt ?? asset?.nextPreventiveAt;
  const inventoryTransactions = asset?.inventoryTransactions ?? [];
  const maintenances = asset?.maintenances ?? [];

  const historyItems = useMemo(() => auditQuery.data?.items ?? [], [auditQuery.data]);

  async function handleCreateMaintenance(): Promise<void> {
    if (!asset) {
      return;
    }

    await maintenanceMutation.mutateAsync({
      assetId: asset.id,
      ...maintenanceForm
    });

    pushToast({ type: 'success', message: 'Manutenção registrada com sucesso.' });
    setShowMaintenance(false);
    setMaintenanceForm({
      type: 'PREVENTIVE',
      status: 'SCHEDULED' as MaintenanceStatus,
      description: '',
      scheduledAt: '',
      startedAt: '',
      finishedAt: '',
      cost: undefined,
      notes: ''
    });
    void assetQuery.refetch();
    void auditQuery.refetch();
  }

  async function handleCreateInventoryTransaction(): Promise<void> {
    if (!asset) {
      return;
    }

    await inventoryMutation.mutateAsync({
      assetId: asset.id,
      ...inventoryForm
    });

    pushToast({ type: 'success', message: 'Movimentação registrada com sucesso.' });
    setShowInventory(false);
    setInventoryForm({
      type: 'TRANSFER',
      quantity: 1,
      fromLocation: '',
      toLocation: '',
      reference: '',
      notes: '',
      occurredAt: ''
    });
    void assetQuery.refetch();
    void auditQuery.refetch();
  }

  async function handleDeleteAsset(): Promise<void> {
    if (!asset) {
      return;
    }

    const confirmed = window.confirm(`Baixar o ativo "${asset.name}"? Essa ação o marcará como removido.`);
    if (!confirmed) {
      return;
    }

    await deleteAssetMutation.mutateAsync(asset.id);
    pushToast({ type: 'success', message: 'Ativo baixado com sucesso.' });
    void navigate(appRoutes.assets);
  }

  if (assetQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={240} />
        <Skeleton height={300} />
      </section>
    );
  }

  if (assetQuery.isError || !asset) {
    return (
      <section className="page-grid">
        <Alert
          variant="danger"
          title="Ativo não encontrado"
          message={getApiErrorMessage(assetQuery.error)}
          action={<Button variant="secondary" onClick={() => void navigate(appRoutes.assets)}>Voltar</Button>}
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
              { label: asset.name }
            ]}
          />
        }
        title={asset.name}
        subtitle={`Código: ${asset.code ?? asset.assetTag ?? '-'} ${asset.serialNumber ? `· Série: ${asset.serialNumber}` : ''}`}
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => void navigate(`${appRoutes.assets}/${asset.id}/edit`)}>
              Editar
            </Button>
            <Button variant="secondary" onClick={() => setShowInventory(true)}>
              Movimentar
            </Button>
            <Button variant="secondary" onClick={() => setShowMaintenance(true)}>
              Agendar manutenção
            </Button>
            <Button variant="secondary" onClick={handleDeleteAsset} disabled={deleteAssetMutation.isPending}>
              Baixar ativo
            </Button>
          </div>
        }
      />

      <div className="metrics-grid">
        <Card>
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Status atual</span>
            <StatusBadge label={assetStatusLabel[asset.status]} tone={assetStatusTone[asset.status]} />
          </div>
        </Card>
        <Card>
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Condição</span>
            <StatusBadge label={assetConditionLabel[asset.condition]} tone={assetConditionTone[asset.condition]} />
          </div>
        </Card>
        <Card>
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Próxima manutenção</span>
            <strong>{nextMaintenanceDate ? formatDateTime(nextMaintenanceDate) : '-'}</strong>
          </div>
        </Card>
        <Card>
          <div style={{ display: 'grid', gap: '0.4rem' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Valor patrimonial</span>
            <strong>{formatCurrency(asset.acquisitionCost ?? null)}</strong>
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '1rem' }}>
        <Card title="Dados gerais e patrimoniais" subtitle="Resumo do cadastro atual e vínculos conhecidos.">
          <dl style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '0.9rem' }}>
            {[
              ['Código patrimonial', asset.code ?? asset.assetTag ?? '-'],
              ['Categoria', asset.category],
              ['Marca', asset.manufacturer ?? asset.brand ?? '-'],
              ['Modelo', asset.model ?? '-'],
              ['Número de série', asset.serialNumber ?? '-'],
              ['Localização', asset.location ?? '-'],
              ['Fornecedor', asset.supplier?.name ?? '-'],
              ['Cliente', asset.client?.name ?? '-'],
              ['Data de aquisição', asset.acquisitionDate ? formatDateTime(asset.acquisitionDate) : '-'],
              ['Garantia até', asset.warrantyUntil ? formatDateTime(asset.warrantyUntil) : '-'],
              ['Depreciação até', asset.depreciationEndDate ? formatDateTime(asset.depreciationEndDate) : '-'],
              ['Ativo', asset.active ? 'Sim' : 'Não']
            ].map(([label, value]) => (
              <div key={label}>
                <dt style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{label}</dt>
                <dd style={{ margin: '0.15rem 0 0', fontWeight: 600 }}>{value}</dd>
              </div>
            ))}
          </dl>

          {asset.description ? (
            <div style={{ marginTop: '1rem' }}>
              <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-muted)' }}>Descrição</h3>
              <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.6 }}>{asset.description}</p>
            </div>
          ) : null}
        </Card>

        <Card title="Resumo operacional" subtitle="Visão rápida para a operação e manutenção.">
          <div style={{ display: 'grid', gap: '0.85rem' }}>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Responsável técnico</span>
              <strong>{asset.assignedTechnicianId ?? '-'}</strong>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Equipe / setor</span>
              <strong>{asset.assignedTeamId ?? '-'}</strong>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Contrato / vínculo</span>
              <strong>{asset.contractId ?? '-'}</strong>
            </div>
            <div>
              <span style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Observações</span>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--text-soft)' }}>{asset.notes ?? 'Sem observações cadastradas.'}</p>
            </div>
          </div>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <Card title="Histórico de manutenções" subtitle="Registros recentes da manutenção do ativo.">
          {!maintenances.length ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Ainda não há manutenção registrada.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {maintenances.map((maintenance) => (
                <div key={maintenance.id} style={{ padding: '0.85rem', borderRadius: '0.75rem', background: 'var(--surface-raised)', display: 'grid', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <strong>{maintenanceTypeLabel[maintenance.type]}</strong>
                    <StatusBadge label={maintenanceStatusLabel[maintenance.status]} tone={maintenanceStatusTone[maintenance.status]} />
                  </div>
                  <span style={{ fontSize: '0.845rem', color: 'var(--text-soft)' }}>{maintenance.description ?? 'Sem descrição'}</span>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>Agendada: {formatDateTime(maintenance.scheduledAt)}</span>
                    {maintenance.startedAt ? <span>Iniciada: {formatDateTime(maintenance.startedAt)}</span> : null}
                    {maintenance.finishedAt ? <span>Finalizada: {formatDateTime(maintenance.finishedAt)}</span> : null}
                    {maintenance.cost != null ? <span>Custo: {formatCurrency(maintenance.cost)}</span> : null}
                  </div>
                  {maintenance.notes ? <p style={{ margin: 0, color: 'var(--text-soft)' }}>{maintenance.notes}</p> : null}
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card title="Movimentações e inventário" subtitle="Entrada, saída e transferências registradas para o ativo.">
          {!inventoryTransactions.length ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Nenhuma movimentação encontrada.</p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem' }}>
              {inventoryTransactions.map((transaction) => (
                <div key={transaction.id} style={{ padding: '0.85rem', borderRadius: '0.75rem', background: 'var(--surface-raised)', display: 'grid', gap: '0.45rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <strong>{inventoryTransactionLabel[transaction.type]}</strong>
                    <StatusBadge label={inventoryTransactionLabel[transaction.type]} tone={inventoryTransactionTone[transaction.type]} />
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    <span>Qtd.: {transaction.quantity}</span>
                    {transaction.fromLocation ? <span>De: {transaction.fromLocation}</span> : null}
                    {transaction.toLocation ? <span>Para: {transaction.toLocation}</span> : null}
                    <span>Em: {formatDateTime(transaction.occurredAt)}</span>
                  </div>
                  {transaction.reference ? <span style={{ color: 'var(--text-soft)' }}>Ref.: {transaction.reference}</span> : null}
                  {transaction.notes ? <p style={{ margin: 0, color: 'var(--text-soft)' }}>{transaction.notes}</p> : null}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card title="Histórico do ativo" subtitle="Eventos de auditoria mais recentes relacionados ao ativo.">
        {!historyItems.length ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Nenhum evento de auditoria encontrado para este recurso.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {historyItems.map((item) => (
              <div key={item.id} style={{ padding: '0.75rem 0.9rem', borderRadius: '0.75rem', background: 'var(--surface-raised)', display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
                <div>
                  <strong style={{ display: 'block', marginBottom: '0.2rem' }}>{item.action}</strong>
                  <span style={{ color: 'var(--text-soft)', fontSize: '0.845rem' }}>{item.actor?.fullName ?? 'Sistema'}</span>
                </div>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{formatDateTime(item.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={showMaintenance} title="Agendar manutenção" onClose={() => setShowMaintenance(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <div className="select">
              <label htmlFor="maintenanceType">Tipo</label>
              <select
                id="maintenanceType"
                value={maintenanceForm.type}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, type: event.target.value as MaintenanceType }))}
              >
                {(['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'CALIBRATION'] as MaintenanceType[]).map((type) => (
                  <option key={type} value={type}>{maintenanceTypeLabel[type]}</option>
                ))}
              </select>
            </div>
            <div className="select">
              <label htmlFor="maintenanceStatus">Status</label>
              <select
                id="maintenanceStatus"
                value={maintenanceForm.status}
                onChange={(event) => setMaintenanceForm((current) => ({ ...current, status: event.target.value as MaintenanceStatus }))}
              >
                {(['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELED'] as MaintenanceStatus[]).map((status) => (
                  <option key={status} value={status}>{maintenanceStatusLabel[status]}</option>
                ))}
              </select>
            </div>
            <label className="field">
              <span>Data agendada *</span>
              <input type="datetime-local" value={maintenanceForm.scheduledAt} onChange={(event) => setMaintenanceForm((current) => ({ ...current, scheduledAt: event.target.value }))} />
            </label>
            <label className="field">
              <span>Início</span>
              <input type="datetime-local" value={maintenanceForm.startedAt ?? ''} onChange={(event) => setMaintenanceForm((current) => ({ ...current, startedAt: event.target.value }))} />
            </label>
            <label className="field">
              <span>Fim</span>
              <input type="datetime-local" value={maintenanceForm.finishedAt ?? ''} onChange={(event) => setMaintenanceForm((current) => ({ ...current, finishedAt: event.target.value }))} />
            </label>
            <label className="field">
              <span>Custo estimado</span>
              <input type="number" min="0" step="0.01" value={maintenanceForm.cost ?? ''} onChange={(event) => setMaintenanceForm((current) => ({ ...current, cost: event.target.value ? Number(event.target.value) : undefined }))} />
            </label>
          </div>
          <label className="field">
            <span>Descrição *</span>
            <textarea rows={3} value={maintenanceForm.description} onChange={(event) => setMaintenanceForm((current) => ({ ...current, description: event.target.value }))} />
          </label>
          <label className="field">
            <span>Observações técnicas</span>
            <textarea rows={3} value={maintenanceForm.notes ?? ''} onChange={(event) => setMaintenanceForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>
          {maintenanceMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(maintenanceMutation.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button variant="secondary" onClick={() => setShowMaintenance(false)}>Cancelar</Button>
            <Button disabled={!maintenanceForm.description || !maintenanceForm.scheduledAt || maintenanceMutation.isPending} onClick={() => void handleCreateMaintenance()}>
              {maintenanceMutation.isPending ? 'Registrando...' : 'Agendar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showInventory} title="Registrar movimentação" onClose={() => setShowInventory(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <div className="select">
              <label htmlFor="inventoryType">Tipo</label>
              <select
                id="inventoryType"
                value={inventoryForm.type}
                onChange={(event) => setInventoryForm((current) => ({ ...current, type: event.target.value as InventoryTransactionType }))}
              >
                {(['INBOUND', 'OUTBOUND', 'ADJUSTMENT', 'TRANSFER'] as InventoryTransactionType[]).map((type) => (
                  <option key={type} value={type}>{inventoryTransactionLabel[type]}</option>
                ))}
              </select>
            </div>
            <label className="field">
              <span>Quantidade</span>
              <input type="number" min="1" step="1" value={inventoryForm.quantity ?? 1} onChange={(event) => setInventoryForm((current) => ({ ...current, quantity: event.target.value ? Number(event.target.value) : 1 }))} />
            </label>
            <label className="field">
              <span>De</span>
              <input value={inventoryForm.fromLocation ?? ''} onChange={(event) => setInventoryForm((current) => ({ ...current, fromLocation: event.target.value }))} />
            </label>
            <label className="field">
              <span>Para</span>
              <input value={inventoryForm.toLocation ?? ''} onChange={(event) => setInventoryForm((current) => ({ ...current, toLocation: event.target.value }))} />
            </label>
            <label className="field">
              <span>Data / hora</span>
              <input type="datetime-local" value={inventoryForm.occurredAt ?? ''} onChange={(event) => setInventoryForm((current) => ({ ...current, occurredAt: event.target.value }))} />
            </label>
          </div>
          <label className="field">
            <span>Referência</span>
            <input value={inventoryForm.reference ?? ''} onChange={(event) => setInventoryForm((current) => ({ ...current, reference: event.target.value }))} />
          </label>
          <label className="field">
            <span>Observações</span>
            <textarea rows={3} value={inventoryForm.notes ?? ''} onChange={(event) => setInventoryForm((current) => ({ ...current, notes: event.target.value }))} />
          </label>
          {inventoryMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(inventoryMutation.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <Button variant="secondary" onClick={() => setShowInventory(false)}>Cancelar</Button>
            <Button disabled={inventoryMutation.isPending} onClick={() => void handleCreateInventoryTransaction()}>
              {inventoryMutation.isPending ? 'Registrando...' : 'Registrar'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
