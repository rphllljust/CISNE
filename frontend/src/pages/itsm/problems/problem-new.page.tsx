import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { useCreateProblem, type Priority } from '@/features/itsm/api/itsm.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { Button, Card, Input, Select, Alert } from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';
import '../itsm.css';

const priorityOptions: Array<{ value: Priority | ''; label: string }> = [
  { value: '', label: 'Padrao' },
  { value: 'LOW', label: 'Baixa' },
  { value: 'MEDIUM', label: 'Media' },
  { value: 'HIGH', label: 'Alta' },
  { value: 'CRITICAL', label: 'Critica' }
];

export function ProblemNewPage(): React.JSX.Element {
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const createMutation = useCreateProblem();

  const [form, setForm] = useState({
    code: '',
    title: '',
    description: '',
    priority: '' as Priority | '',
    impact: '',
    rootCause: '',
    workaround: '',
    ownerId: '',
    relatedServiceOrderId: ''
  });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    try {
      const created = await createMutation.mutateAsync({
        code: form.code.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        priority: form.priority || undefined,
        impact: form.impact.trim() || undefined,
        rootCause: form.rootCause.trim() || undefined,
        workaround: form.workaround.trim() || undefined,
        ownerId: form.ownerId.trim() || undefined,
        relatedServiceOrderId: form.relatedServiceOrderId.trim() || undefined
      });

      pushToast({ type: 'success', message: `Problema ${created.code} criado com sucesso.` });
      void navigate(`${appRoutes.itsmProblems}/${created.id}`);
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
            <h1 className="itsm-title">Novo problema</h1>
            <p className="itsm-subtitle">Registre um problema com causa, contorno e contexto operacional.</p>
          </div>
        </div>
      </div>

      {createMutation.isError ? <Alert variant="danger" message={getApiErrorMessage(createMutation.error)} /> : null}

      <form onSubmit={handleSubmit}>
        <Card className="itsm-panel itsm-animate-in itsm-animate-delay-1" title="Dados do problema" subtitle="Preencha os campos principais para iniciar a analise.">
          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <Input label="Codigo" value={form.code} onChange={(e) => setForm((current) => ({ ...current, code: e.target.value }))} />
            <Input label="Titulo" value={form.title} onChange={(e) => setForm((current) => ({ ...current, title: e.target.value }))} />
            <Select
              label="Prioridade"
              value={form.priority}
              onChange={(e) => setForm((current) => ({ ...current, priority: e.target.value as Priority | '' }))}
              options={priorityOptions}
            />
          </div>

          <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
            <div className="field">
              <label htmlFor="description">Descricao</label>
              <textarea
                id="description"
                rows={5}
                value={form.description}
                onChange={(e) => setForm((current) => ({ ...current, description: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="impact">Impacto</label>
              <textarea id="impact" rows={3} value={form.impact} onChange={(e) => setForm((current) => ({ ...current, impact: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="rootCause">Causa raiz</label>
              <textarea id="rootCause" rows={3} value={form.rootCause} onChange={(e) => setForm((current) => ({ ...current, rootCause: e.target.value }))} />
            </div>
            <div className="field">
              <label htmlFor="workaround">Contorno</label>
              <textarea id="workaround" rows={3} value={form.workaround} onChange={(e) => setForm((current) => ({ ...current, workaround: e.target.value }))} />
            </div>
          </div>

          <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', marginTop: 16 }}>
            <Input label="Responsavel (ID)" value={form.ownerId} onChange={(e) => setForm((current) => ({ ...current, ownerId: e.target.value }))} />
            <Input
              label="OS relacionada (ID)"
              value={form.relatedServiceOrderId}
              onChange={(e) => setForm((current) => ({ ...current, relatedServiceOrderId: e.target.value }))}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 20 }}>
            <Button className="itsm-action-btn" type="button" variant="secondary" onClick={() => void navigate(appRoutes.itsmProblems)}>
              Cancelar
            </Button>
            <Button className="itsm-action-btn" type="submit" disabled={createMutation.isPending}>
              {createMutation.isPending ? 'Salvando...' : 'Criar problema'}
            </Button>
          </div>
        </Card>
      </form>
    </section>
  );
}

export default ProblemNewPage;
