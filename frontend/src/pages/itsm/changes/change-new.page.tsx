import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { type ChangeType, type Priority, useCreateChange } from '@/features/itsm/api/itsm.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Button, Card, Input, Select, Alert } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';
import '../itsm.css';

const typeOptions: Array<{ value: ChangeType | ''; label: string }> = [
  { value: '', label: 'Selecione' },
  { value: 'STANDARD', label: 'Padrao' },
  { value: 'NORMAL', label: 'Normal' },
  { value: 'EMERGENCY', label: 'Emergencial' }
];

const riskOptions: Array<{ value: Priority | ''; label: string }> = [
  { value: '', label: 'Padrao' },
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'CRITICAL', label: 'Critica' }
];

export function ChangeNewPage(): React.JSX.Element {
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const createMutation = useCreateChange();

  const [form, setForm] = useState({
    code: '',
    title: '',
    description: '',
    category: '' as ChangeType | '',
    riskLevel: '' as Priority | '',
    impactAnalysis: '',
    implementationPlan: '',
    rollbackPlan: '',
    scheduledStartAt: '',
    scheduledEndAt: '',
    problemId: '',
    relatedServiceOrderId: ''
  });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    try {
      const created = await createMutation.mutateAsync({
        code: form.code.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category || undefined,
        riskLevel: form.riskLevel || undefined,
        impactAnalysis: form.impactAnalysis.trim() || undefined,
        implementationPlan: form.implementationPlan.trim() || undefined,
        rollbackPlan: form.rollbackPlan.trim() || undefined,
        scheduledStartAt: form.scheduledStartAt || undefined,
        scheduledEndAt: form.scheduledEndAt || undefined,
        problemId: form.problemId.trim() || undefined,
        relatedServiceOrderId: form.relatedServiceOrderId.trim() || undefined
      });

      pushToast({ type: 'success', message: `Mudanca ${created.code} criada com sucesso.` });
      void navigate(`${appRoutes.itsmChanges}/${created.id}`);
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  return (
    <section className="page-grid">
      <div className="itsm-hero itsm-animate-in">
        <div className="itsm-hero-grid">
          <div>
            <p className="itsm-eyebrow">ITSM</p>
            <h1 className="itsm-title">Nova solicitacao de mudanca</h1>
            <p className="itsm-subtitle">Registre mudancas com categoria, risco e plano de rollback.</p>
          </div>
        </div>
      </div>

      {createMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(createMutation.error)} /> : null}

      <form onSubmit={handleSubmit}>
        <Card className="itsm-panel itsm-animate-in itsm-animate-delay-1" title="Dados da mudanca" subtitle="Preencha os campos principais para abrir a solicitacao.">
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <Input label="Codigo" value={form.code} onChange={(e) => setForm((current) => ({ ...current, code: e.target.value }))} />
            <Input label="Titulo" value={form.title} onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))} />
            <Select
              label="Categoria"
              value={form.category}
              onChange={(e) => setForm((current) => ({ ...current, category: e.target.value as ChangeType | '' }))}
              options={typeOptions}
            />
            <Select
              label="Risco"
              value={form.riskLevel}
              onChange={(e) => setForm((current) => ({ ...current, riskLevel: e.target.value as Priority | '' }))}
              options={riskOptions}
            />
          </div>

          <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
            <div className="field">
              <label htmlFor="changeDescription">Descricao</label>
              <textarea id="changeDescription" rows={5} value={form.description} onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="impactAnalysis">Analise de impacto</label>
              <textarea id="impactAnalysis" rows={3} value={form.impactAnalysis} onChange={(e) => setForm((current) => ({ ...current, impactAnalysis: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="implementationPlan">Plano de implementacao</label>
              <textarea id="implementationPlan" rows={3} value={form.implementationPlan} onChange={(e) => setForm((current) => ({ ...current, implementationPlan: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="rollbackPlan">Plano de rollback</label>
              <textarea id="rollbackPlan" rows={3} value={form.rollbackPlan} onChange={(e) => setForm((current) => ({ ...current, rollbackPlan: e.target.value }))} />
            </div>
          </div>

          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: 16 }}>
            <Input label="Inicio agendado" type="datetime-local" value={form.scheduledStartAt} onChange={(e) => setForm((current) => ({ ...current, scheduledStartAt: e.target.value }))} />
            <Input label="Fim agendado" type="datetime-local" value={form.scheduledEndAt} onChange={(e) => setForm((current) => ({ ...current, scheduledEndAt: e.target.value }))} />
            <Input label="Problema relacionado (ID)" value={form.problemId} onChange={(e) => setForm((current) => ({ ...current, problemId: e.target.value }))} />
            <Input
              label="OS relacionada (ID)"
              value={form.relatedServiceOrderId}
              onChange={(e) => setForm((current) => ({ ...current, relatedServiceOrderId: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 20 }}>
            <Button className="itsm-action-btn" type="button" variant="secondary" onClick={() => void navigate(appRoutes.itsmChanges)}>
              Cancelar
            </Button>
            <Button className="itsm-action-btn" type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Salvando...' : 'Criar mudanca'}
            </Button>
          </div>
        </Card>
      </form>
    </section>
  );
}

export default ChangeNewPage;
