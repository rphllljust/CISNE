import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, PencilLine, Trash2 } from 'lucide-react';

import {
  type CreateMaintenanceInput,
  type MaintenanceType,
  useAssetById,
  useCreateMaintenance,
  useDeleteAsset
} from '@/features/assets/api/assets.api';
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

import '../../pages.css';

const statusLabel = {
  IN_STOCK: 'Em estoque',
  IN_USE: 'Em uso',
  MAINTENANCE: 'Manutencao',
  RETIRED: 'Fora de uso',
  DISPOSED: 'Baixado'
} as const;
const statusTone = { IN_STOCK: 'green', IN_USE: 'green', MAINTENANCE: 'orange', RETIRED: 'gray', DISPOSED: 'red' } as const;
const conditionLabel = { NEW: 'Novo', GOOD: 'Bom', FAIR: 'Regular', POOR: 'Ruim', DAMAGED: 'Danificado' } as const;
const conditionTone = { NEW: 'blue', GOOD: 'green', FAIR: 'orange', POOR: 'red', DAMAGED: 'red' } as const;
const maintTypeLabel: Record<MaintenanceType, string> = {
  PREVENTIVE: 'Preventiva',
  CORRECTIVE: 'Corretiva',
  INSPECTION: 'Inspecao',
  CALIBRATION: 'Calibracao'
};
const maintStatusLabel = { SCHEDULED: 'Programada', IN_PROGRESS: 'Em andamento', COMPLETED: 'Concluida', CANCELED: 'Cancelada' } as const;
const maintStatusTone = { SCHEDULED: 'blue', IN_PROGRESS: 'orange', COMPLETED: 'green', CANCELED: 'gray' } as const;

function formatCurrency(v: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(v);
}

export function AssetDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const assetQuery = useAssetById(id);
  const createMaint = useCreateMaintenance();
  const deleteAsset = useDeleteAsset();

  const [showMaint, setShowMaint] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [maintForm, setMaintForm] = useState<Omit<CreateMaintenanceInput, 'assetId'>>({
    type: 'PREVENTIVE',
    description: '',
    scheduledAt: '',
    cost: undefined,
    notes: ''
  });

  const asset = assetQuery.data;

  async function handleCreateMaint(): Promise<void> {
    await createMaint.mutateAsync({ assetId: id, ...maintForm });
    setShowMaint(false);
    setMaintForm({ type: 'PREVENTIVE', description: '', scheduledAt: '', notes: '' });
    void assetQuery.refetch();
  }

  async function handleDelete(): Promise<void> {
    await deleteAsset.mutateAsync(id);
    setShowDelete(false);
    void navigate(appRoutes.assets);
  }

  if (assetQuery.isLoading) {
    return <section className="page-grid"><Skeleton height={64} /><Skeleton height={240} /></section>;
  }

  if (assetQuery.isError || !asset) {
    return (
      <section className="page-grid">
        <Alert variant="danger" title="Ativo nao encontrado" message={getApiErrorMessage(assetQuery.error)}
          action={<Button variant="secondary" onClick={() => void navigate(appRoutes.assets)}>Voltar</Button>} />
      </section>
    );
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Operacoes"
        breadcrumbs={
          <Breadcrumbs items={[
            { label: 'Painel', to: appRoutes.dashboard },
            { label: 'Ativos', to: appRoutes.assets },
            { label: asset.name }
          ]} />
        }
        title={asset.name}
        subtitle={`Codigo: ${asset.code}${asset.serialNumber ? ` - S/N: ${asset.serialNumber}` : ''}`}
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <StatusBadge label={statusLabel[asset.status]} tone={statusTone[asset.status]} />
            <StatusBadge label={conditionLabel[asset.condition]} tone={conditionTone[asset.condition]} />
            <Button size="sm" variant="secondary" onClick={() => void navigate(`${appRoutes.assets}/${id}/edit`)}>
              <PencilLine size={14} style={{ marginRight: 6 }} />
              Editar
            </Button>
            <Button size="sm" variant="danger" onClick={() => setShowDelete(true)}>
              <Trash2 size={14} style={{ marginRight: 6 }} />
              Excluir
            </Button>
            <Button size="sm" onClick={() => setShowMaint(true)}>
              <CalendarPlus size={14} style={{ marginRight: 6 }} />
              Agendar manutenção
            </Button>
          </div>
        }
      />

      <div className="detail-grid">
        <Card>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>DADOS DO ATIVO</h3>
          <dl className="detail-fields">
            {[
              ['Marca', asset.brand],
              ['Modelo', asset.model],
              ['Localizacao', asset.location],
              ['Data de aquisicao', asset.acquisitionDate ? formatDateTime(asset.acquisitionDate) : null],
              ['Garantia ate', asset.warrantyUntil ? formatDateTime(asset.warrantyUntil) : null],
              ['Proxima manutencao preventiva', asset.nextPreventiveAt ? formatDateTime(asset.nextPreventiveAt) : null],
              ['Cliente', asset.client?.name],
              ['Fornecedor', asset.supplier?.name]
            ].map(([label, value]) => (value ? (
              <div key={String(label)} className="detail-field">
                <dt className="detail-field-label">{label}</dt>
                <dd className="detail-field-value">{value}</dd>
              </div>
            ) : null))}
          </dl>
        </Card>

        {asset.notes && (
          <Card>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.5rem', color: 'var(--text-muted)' }}>OBSERVACOES</h3>
            <p style={{ color: 'var(--text-soft)', lineHeight: 1.6 }}>{asset.notes}</p>
          </Card>
        )}
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>HISTORICO DE MANUTENCAO</h3>
          <Button size="sm" variant="secondary" onClick={() => setShowMaint(true)}>
            <CalendarPlus size={14} style={{ marginRight: 6 }} />
            Agendar
          </Button>
        </div>
        <hr className="section-divider" />
        {!asset.maintenances?.length ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Ainda nao ha registros de manutencao.</p>
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {asset.maintenances.map((m) => (
              <div key={m.id} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '0.5rem', padding: '0.75rem', background: 'var(--surface-raised)', borderRadius: '0.5rem' }}>
                <div>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.25rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{maintTypeLabel[m.type]}</span>
                    <StatusBadge
                      label={maintStatusLabel[m.status as keyof typeof maintStatusLabel] ?? m.status}
                      tone={maintStatusTone[m.status as keyof typeof maintStatusTone] ?? 'gray'}
                    />
                  </div>
                  <p style={{ fontSize: '0.845rem', color: 'var(--text-soft)', margin: 0 }}>{m.description}</p>
                  {m.notes && <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>{m.notes}</p>}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{formatDateTime(m.scheduledAt)}</div>
                  {m.cost != null && <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{formatCurrency(m.cost)}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={showMaint}
        title="Agendar manutencao"
        onClose={() => setShowMaint(false)}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'block', marginBottom: '0.25rem' }}>Tipo *</label>
            <select
              value={maintForm.type}
              onChange={(e) => setMaintForm(f => ({ ...f, type: e.target.value as MaintenanceType }))}
              style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '0.375rem', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.875rem' }}
            >
              {(['PREVENTIVE', 'CORRECTIVE', 'INSPECTION', 'CALIBRATION'] as MaintenanceType[]).map((t) => (
                <option key={t} value={t}>{maintTypeLabel[t]}</option>
              ))}
            </select>
          </div>
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'block', marginBottom: '0.25rem' }}>Descricao *</label>
            <textarea
              value={maintForm.description}
              onChange={(e) => setMaintForm(f => ({ ...f, description: e.target.value }))}
              rows={2}
              style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '0.375rem', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.875rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'block', marginBottom: '0.25rem' }}>Data agendada *</label>
            <input
              type="datetime-local"
              value={maintForm.scheduledAt}
              onChange={(e) => setMaintForm(f => ({ ...f, scheduledAt: e.target.value }))}
              style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '0.375rem', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.875rem', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ fontSize: '0.875rem', fontWeight: 500, display: 'block', marginBottom: '0.25rem' }}>Custo estimado (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={maintForm.cost ?? ''}
              onChange={(e) => setMaintForm(f => ({ ...f, cost: e.target.value ? parseFloat(e.target.value) : undefined }))}
              style={{ width: '100%', padding: '0.5rem 0.75rem', border: '1px solid var(--border)', borderRadius: '0.375rem', background: 'var(--surface)', color: 'var(--text)', fontSize: '0.875rem', boxSizing: 'border-box' }}
            />
          </div>
          {createMaint.isError && <Alert variant="danger" message={getApiErrorMessage(createMaint.error)} />}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowMaint(false)}>Cancelar</Button>
            <Button disabled={!maintForm.description || !maintForm.scheduledAt || createMaint.isPending} onClick={() => void handleCreateMaint()}>
              {createMaint.isPending ? 'Agendando...' : 'Agendar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showDelete}
        title="Excluir ativo"
        onClose={() => setShowDelete(false)}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.6 }}>
            Essa ação remove o ativo da operação e o marca como excluído logicamente. O histórico de manutenções e movimentações continua preservado.
          </p>
          {deleteAsset.isError && <Alert variant="danger" message={getApiErrorMessage(deleteAsset.error)} />}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowDelete(false)} disabled={deleteAsset.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleteAsset.isPending}>
              {deleteAsset.isPending ? 'Excluindo...' : 'Excluir ativo'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
