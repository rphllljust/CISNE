import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  type ChangeStatus,
  type ChangeType,
  type Priority,
  useChangeById,
  useUpdateChange
} from '@/features/itsm/api/itsm.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import { Alert, Button, Card, Input, PageHeader, Select, Skeleton, StatusBadge } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';
import '../itsm.css';

const statusTone: Record<ChangeStatus, 'gray' | 'orange' | 'green' | 'blue' | 'red'> = {
  DRAFT: 'gray',
  SUBMITTED: 'orange',
  APPROVED: 'blue',
  REJECTED: 'red',
  SCHEDULED: 'orange',
  IMPLEMENTING: 'orange',
  REVIEW: 'blue',
  COMPLETED: 'green',
  CANCELED: 'gray'
};

const typeTone: Record<ChangeType, 'green' | 'blue' | 'red'> = {
  STANDARD: 'green',
  NORMAL: 'blue',
  EMERGENCY: 'red'
};

const riskTone: Record<Priority, 'green' | 'orange' | 'red'> = {
  LOW: 'green',
  MEDIUM: 'orange',
  HIGH: 'red',
  CRITICAL: 'red'
};

function actorLabel(actor?: { name?: string | null; email?: string | null } | null): string {
  if (!actor) return '-';
  return actor.name || actor.email || '-';
}

export function ChangeDetailPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const changeQuery = useChangeById(id);
  const updateMutation = useUpdateChange();

  const change = useMemo(() => changeQuery.data, [changeQuery.data]);
  const [form, setForm] = useState({
    status: '' as ChangeStatus | '',
    title: '',
    description: '',
    impactAnalysis: '',
    implementationPlan: '',
    rollbackPlan: '',
    scheduledStartAt: '',
    scheduledEndAt: '',
    problemId: ''
  });

  useEffect(() => {
    if (!change) {
      return;
    }

    setForm((current) => ({
      status: current.status || change.status,
      title: current.title || change.title,
      description: current.description || change.description,
      impactAnalysis: current.impactAnalysis || change.impactAnalysis || '',
      implementationPlan: current.implementationPlan || change.implementationPlan || '',
      rollbackPlan: current.rollbackPlan || change.rollbackPlan || '',
      scheduledStartAt: current.scheduledStartAt || (change.scheduledStartAt ? change.scheduledStartAt.slice(0, 16) : ''),
      scheduledEndAt: current.scheduledEndAt || (change.scheduledEndAt ? change.scheduledEndAt.slice(0, 16) : ''),
      problemId: current.problemId || change.problemId || ''
    }));
  }, [change]);

  if (changeQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={280} />
      </section>
    );
  }

  if (changeQuery.isError || !change) {
    return (
      <section className="page-grid">
        <PageHeader title="Mudanca" subtitle="Nao foi possivel carregar os dados da solicitacao de mudanca." />
        <Alert variant="danger" message={getApiErrorMessage(changeQuery.error)} action={<Button variant="secondary" onClick={() => void navigate(appRoutes.itsmChanges)}>Voltar</Button>} />
      </section>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    try {
      await updateMutation.mutateAsync({
        id: currentChange.id,
        status: form.status || undefined,
        title: form.title.trim() || undefined,
        description: form.description.trim() || undefined,
        impactAnalysis: form.impactAnalysis.trim() || undefined,
        implementationPlan: form.implementationPlan.trim() || undefined,
        rollbackPlan: form.rollbackPlan.trim() || undefined,
        scheduledStartAt: form.scheduledStartAt || undefined,
        scheduledEndAt: form.scheduledEndAt || undefined,
        problemId: form.problemId.trim() || undefined
      });
      pushToast({ type: 'success', message: 'Mudanca atualizada.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  const currentChange = change!;
  const problem = currentChange.problem;

  return (
    <section className="page-grid">
      <div className="itsm-hero itsm-animate-in">
        <div className="itsm-hero-grid">
          <div>
            <p className="itsm-eyebrow">ITSM</p>
            <h1 className="itsm-title">{currentChange.title}</h1>
            <p className="itsm-subtitle">{currentChange.description}</p>
            <div className="itsm-chip-row" style={{ marginTop: 14 }}>
              <StatusBadge label={currentChange.status} tone={statusTone[currentChange.status]} />
              <StatusBadge label={currentChange.type} tone={typeTone[currentChange.type]} />
              <StatusBadge label={currentChange.riskLevel} tone={riskTone[currentChange.riskLevel]} />
            </div>
          </div>
          <div className="itsm-toolbar">
            <Button className="itsm-action-btn" variant="secondary" onClick={() => void navigate(appRoutes.itsmChanges)}>Voltar</Button>
          </div>
        </div>
      </div>

      <div className="itsm-metrics-grid itsm-animate-in itsm-animate-delay-1">
        <Card className="itsm-panel" title="Status"><StatusBadge label={currentChange.status} tone={statusTone[currentChange.status]} className="itsm-status" /></Card>
        <Card className="itsm-panel" title="Tipo"><StatusBadge label={currentChange.type} tone={typeTone[currentChange.type]} className="itsm-status" /></Card>
        <Card className="itsm-panel" title="Risco"><StatusBadge label={currentChange.riskLevel} tone={riskTone[currentChange.riskLevel]} className="itsm-status" /></Card>
        <Card className="itsm-panel" title="Responsavel"><strong>{actorLabel(currentChange.assignedTo)}</strong></Card>
        <Card className="itsm-panel" title="Problema"><strong>{problem ? problem.code : '-'}</strong></Card>
        <Card className="itsm-panel" title="Criada em"><strong>{formatDateTime(currentChange.createdAt)}</strong></Card>
      </div>

      <Card className="itsm-panel itsm-animate-in itsm-animate-delay-2" title="Editar mudanca" subtitle="Atualize status e dados operacionais sem sair da tela.">
        <form onSubmit={handleSubmit} className="itsm-stack">
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <Select
              label="Status"
              value={form.status || currentChange.status}
              onChange={(e) => setForm((current) => ({ ...current, status: e.target.value as ChangeStatus }))}
              options={[
                { value: 'DRAFT', label: 'Rascunho' },
                { value: 'SUBMITTED', label: 'Submetida' },
                { value: 'APPROVED', label: 'Aprovada' },
                { value: 'REJECTED', label: 'Rejeitada' },
                { value: 'SCHEDULED', label: 'Agendada' },
                { value: 'IMPLEMENTING', label: 'Implementando' },
                { value: 'REVIEW', label: 'Revisao' },
                { value: 'COMPLETED', label: 'Concluida' },
                { value: 'CANCELED', label: 'Cancelada' }
              ]}
            />
            <Input label="Titulo" value={form.title || currentChange.title} onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))} />
            <Input label="Problema relacionado (ID)" value={form.problemId || currentChange.problemId || ''} onChange={(e) => setForm((current) => ({ ...current, problemId: e.target.value }))} />
            <Input label="Inicio agendado" type="datetime-local" value={form.scheduledStartAt || (currentChange.scheduledStartAt ? currentChange.scheduledStartAt.slice(0, 16) : '')} onChange={(e) => setForm((current) => ({ ...current, scheduledStartAt: e.target.value }))} />
          </div>

          <div className="field">
            <label htmlFor="changeDescription">Descricao</label>
            <textarea id="changeDescription" rows={4} value={form.description || currentChange.description} onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))} />
          </div>

          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <div className="field">
              <label htmlFor="impactAnalysis">Impacto</label>
              <textarea id="impactAnalysis" rows={3} value={form.impactAnalysis || currentChange.impactAnalysis || ''} onChange={(e) => setForm((current) => ({ ...current, impactAnalysis: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="implementationPlan">Implementacao</label>
              <textarea id="implementationPlan" rows={3} value={form.implementationPlan || currentChange.implementationPlan || ''} onChange={(e) => setForm((current) => ({ ...current, implementationPlan: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="rollbackPlan">Rollback</label>
              <textarea id="rollbackPlan" rows={3} value={form.rollbackPlan || currentChange.rollbackPlan || ''} onChange={(e) => setForm((current) => ({ ...current, rollbackPlan: e.target.value }))} />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button className="itsm-action-btn" type="submit" disabled={updateMutation.isPending}>{updateMutation.isPending ? 'Salvando...' : 'Atualizar mudanca'}</Button>
          </div>
        </form>
      </Card>

      <Card className="itsm-panel itsm-animate-in itsm-animate-delay-3" title="Problema vinculado">
        {problem ? (
          <div className="itsm-stack">
            <div><strong>{problem.code}</strong> - {problem.title}</div>
            <div>{problem.status}</div>
            <div style={{ color: 'var(--text-muted)' }}>{problem.description ?? 'Sem descricao detalhada'}</div>
          </div>
        ) : (
          <span style={{ color: 'var(--text-muted)' }}>Nenhum problema vinculado.</span>
        )}
      </Card>
    </section>
  );
}

export default ChangeDetailPage;
