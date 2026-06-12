import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import {
  type AttachmentCategory,
  type Priority,
  type ProblemActionStatus,
  type ProblemStatus,
  useCreateAction,
  useCreateAttachment,
  useCreateComment,
  useCreateIncident,
  useCreateRisk,
  useProblemById,
  useUpdateProblem
} from '@/features/itsm/api/itsm.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Button,
  Card,
  Input,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';
import '../itsm.css';

const statusTone: Record<ProblemStatus, 'red' | 'orange' | 'blue' | 'green' | 'gray'> = {
  OPEN: 'red',
  UNDER_INVESTIGATION: 'orange',
  KNOWN_ERROR: 'blue',
  RESOLVED: 'green',
  CLOSED: 'gray'
};

const priorityTone: Record<Priority, 'green' | 'orange' | 'red'> = {
  LOW: 'green',
  MEDIUM: 'orange',
  HIGH: 'red',
  CRITICAL: 'red'
};

const priorityLabel: Record<Priority, string> = {
  LOW: 'Baixa',
  MEDIUM: 'Media',
  HIGH: 'Alta',
  CRITICAL: 'Critica'
};

const actionStatusOptions: Array<{ value: ProblemActionStatus; label: string }> = [
  { value: 'OPEN', label: 'Aberto' },
  { value: 'IN_PROGRESS', label: 'Em andamento' },
  { value: 'BLOCKED', label: 'Bloqueado' },
  { value: 'DONE', label: 'Concluido' },
  { value: 'CANCELED', label: 'Cancelado' }
];

const attachmentCategoryOptions: Array<{ value: AttachmentCategory; label: string }> = [
  { value: 'DOCUMENT', label: 'Documento' },
  { value: 'BEFORE', label: 'Antes' },
  { value: 'AFTER', label: 'Depois' },
  { value: 'SIGNATURE', label: 'Assinatura' },
  { value: 'OTHER', label: 'Outro' }
];

function actorLabel(actor?: { name?: string | null; email?: string | null } | null): string {
  if (!actor) return '-';
  return actor.name || actor.email || '-';
}

export function ProblemDetailPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const problemQuery = useProblemById(id);
  const updateProblemMutation = useUpdateProblem();
  const createCommentMutation = useCreateComment(id);
  const createAttachmentMutation = useCreateAttachment(id);
  const createIncidentMutation = useCreateIncident(id);
  const createActionMutation = useCreateAction(id);
  const createRiskMutation = useCreateRisk(id);

  const [commentMessage, setCommentMessage] = useState('');
  const [attachmentCategory, setAttachmentCategory] = useState<AttachmentCategory>('DOCUMENT');
  const [incidentForm, setIncidentForm] = useState({ title: '', description: '', incidentCode: '', serviceOrderId: '', source: 'MANUAL' });
  const [actionForm, setActionForm] = useState({
    title: '',
    description: '',
    status: 'OPEN' as ProblemActionStatus,
    dueAt: '',
    ownerId: ''
  });
  const [riskForm, setRiskForm] = useState({
    title: '',
    description: '',
    severity: 'MEDIUM' as Priority,
    mitigation: '',
    ownerId: '',
    status: 'OPEN'
  });

  const problem = useMemo(() => problemQuery.data, [problemQuery.data]);

  async function handleStatusChange(nextStatus: ProblemStatus): Promise<void> {
    if (!problem) return;

    try {
      await updateProblemMutation.mutateAsync({ id: problem.id, status: nextStatus });
      pushToast({ type: 'success', message: 'Status atualizado.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  async function handleCommentSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (!commentMessage.trim()) return;

    try {
      await createCommentMutation.mutateAsync({ message: commentMessage.trim(), visibility: 'INTERNAL' });
      setCommentMessage('');
      pushToast({ type: 'success', message: 'Comentario adicionado.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  async function handleAttachmentChange(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      await createAttachmentMutation.mutateAsync({ file, category: attachmentCategory });
      pushToast({ type: 'success', message: 'Anexo enviado.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    } finally {
      event.target.value = '';
    }
  }

  async function handleIncidentSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    try {
      await createIncidentMutation.mutateAsync({
        title: incidentForm.title.trim(),
        description: incidentForm.description.trim() || undefined,
        incidentCode: incidentForm.incidentCode.trim() || undefined,
        serviceOrderId: incidentForm.serviceOrderId.trim() || undefined,
        source: incidentForm.source.trim() || undefined
      });
      setIncidentForm({ title: '', description: '', incidentCode: '', serviceOrderId: '', source: 'MANUAL' });
      pushToast({ type: 'success', message: 'Incidente vinculado.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  async function handleActionSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    try {
      await createActionMutation.mutateAsync({
        title: actionForm.title.trim(),
        description: actionForm.description.trim(),
        status: actionForm.status,
        dueAt: actionForm.dueAt || undefined,
        ownerId: actionForm.ownerId.trim() || undefined
      });
      setActionForm({ title: '', description: '', status: 'OPEN', dueAt: '', ownerId: '' });
      pushToast({ type: 'success', message: 'Plano de acao criado.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  async function handleRiskSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();

    try {
      await createRiskMutation.mutateAsync({
        title: riskForm.title.trim(),
        description: riskForm.description.trim(),
        severity: riskForm.severity,
        mitigation: riskForm.mitigation.trim() || undefined,
        ownerId: riskForm.ownerId.trim() || undefined,
        status: riskForm.status
      });
      setRiskForm({ title: '', description: '', severity: 'MEDIUM', mitigation: '', ownerId: '', status: 'OPEN' });
      pushToast({ type: 'success', message: 'Risco registrado.' });
    } catch (error) {
      pushToast({ type: 'error', message: getApiErrorMessage(error) });
    }
  }

  if (problemQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={240} />
        <Skeleton height={320} />
      </section>
    );
  }

  if (problemQuery.isError || !problem) {
    return (
      <section className="page-grid">
        <PageHeader title="Problema" subtitle="Nao foi possivel carregar os dados do problema." />
        <Alert variant="danger" message={getApiErrorMessage(problemQuery.error)} action={<Button variant="secondary" onClick={() => void navigate(appRoutes.itsmProblems)}>Voltar</Button>} />
      </section>
    );
  }

  const comments = problem.comments ?? [];
  const attachments = problem.attachments ?? [];
  const incidents = problem.incidents ?? [];
  const actions = problem.actionPlans ?? [];
  const risks = problem.risks ?? [];
  const timeline = problem.timeline ?? [];

  return (
    <section className="page-grid">
      <div className="itsm-hero itsm-animate-in">
        <div className="itsm-hero-grid">
          <div>
            <p className="itsm-eyebrow">ITSM</p>
            <h1 className="itsm-title">{problem.title}</h1>
            <p className="itsm-subtitle">{problem.description}</p>
            <div className="itsm-chip-row" style={{ marginTop: 14 }}>
              <StatusBadge label={problem.status.replaceAll('_', ' ')} tone={statusTone[problem.status]} />
              <StatusBadge label={priorityLabel[problem.priority]} tone={priorityTone[problem.priority]} />
              <StatusBadge label={problem.code} tone="info" />
            </div>
          </div>
          <div className="itsm-toolbar">
            <Button className="itsm-action-btn" variant="secondary" onClick={() => void handleStatusChange('UNDER_INVESTIGATION')}>Investigar</Button>
            <Button className="itsm-action-btn" variant="secondary" onClick={() => void handleStatusChange('KNOWN_ERROR')}>Known error</Button>
            <Button className="itsm-action-btn" variant="secondary" onClick={() => void handleStatusChange('RESOLVED')}>Resolver</Button>
            <Button className="itsm-action-btn" onClick={() => void handleStatusChange('CLOSED')}>Fechar</Button>
          </div>
        </div>
      </div>

      <div className="itsm-metrics-grid itsm-animate-in itsm-animate-delay-1">
        <Card className="itsm-panel" title="Status">
          <StatusBadge label={problem.status.replaceAll('_', ' ')} tone={statusTone[problem.status]} className="itsm-status" />
        </Card>
        <Card className="itsm-panel" title="Prioridade">
          <StatusBadge label={priorityLabel[problem.priority]} tone={priorityTone[problem.priority]} className="itsm-status" />
        </Card>
        <Card className="itsm-panel" title="Responsavel">
          <strong>{problem.assignedTo?.name ?? '-'}</strong>
        </Card>
        <Card className="itsm-panel" title="Incidentes">
          <strong>{problem.incidentCount ?? incidents.length}</strong>
        </Card>
        <Card className="itsm-panel" title="Comentarios">
          <strong>{problem.commentCount ?? comments.length}</strong>
        </Card>
        <Card className="itsm-panel" title="Anexos">
          <strong>{problem.attachmentCount ?? attachments.length}</strong>
        </Card>
      </div>

      <div className="itsm-two-col itsm-animate-in itsm-animate-delay-2">
        <Card className="itsm-panel" title="Resumo operacional" subtitle="Campos base do RCA">
          <div className="itsm-stack">
            <div><strong>Codigo:</strong> {problem.code}</div>
            <div><strong>Aberto por:</strong> {actorLabel(problem.openedBy)}</div>
            <div><strong>Aberto em:</strong> {formatDateTime(problem.openedAt)}</div>
            <div><strong>Impacto:</strong> {problem.impact || '-'}</div>
            <div><strong>Causa raiz:</strong> {problem.rootCause || '-'}</div>
            <div><strong>Contorno:</strong> {problem.workaround || '-'}</div>
            <div><strong>OS relacionada:</strong> {problem.relatedServiceOrderId || '-'}</div>
            <div><strong>Resolvido em:</strong> {problem.resolvedAt ? formatDateTime(problem.resolvedAt) : '-'}</div>
            <div><strong>Fechado em:</strong> {problem.closedAt ? formatDateTime(problem.closedAt) : '-'}</div>
          </div>
        </Card>

        <Card className="itsm-panel" title="Novo comentario">
          <form onSubmit={handleCommentSubmit} className="itsm-stack">
            <div className="field">
              <label htmlFor="commentMessage">Mensagem</label>
              <textarea id="commentMessage" rows={4} value={commentMessage} onChange={(e) => setCommentMessage(e.target.value)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button className="itsm-action-btn" type="submit" disabled={createCommentMutation.isPending}>Adicionar</Button>
            </div>
          </form>
          {comments.length > 0 ? (
            <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
              {comments.slice(0, 4).map((comment) => (
                <div key={comment.id} style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 10 }}>
                  <div style={{ fontWeight: 600 }}>{actorLabel(comment.author)}</div>
                  <div style={{ color: 'var(--text-soft)' }}>{comment.message}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{formatDateTime(comment.createdAt)}</div>
                </div>
              ))}
            </div>
          ) : null}
        </Card>
      </div>

      <Card className="itsm-panel itsm-animate-in itsm-animate-delay-3" title="Anexos">
        <div className="itsm-toolbar" style={{ justifyContent: 'flex-start', alignItems: 'center' }}>
          <Select
            label="Categoria"
            value={attachmentCategory}
            onChange={(e) => setAttachmentCategory(e.target.value as AttachmentCategory)}
            options={attachmentCategoryOptions}
          />
          <Button className="itsm-action-btn" type="button" variant="secondary" onClick={() => fileInputRef.current?.click()}>
            Enviar arquivo
          </Button>
          <input ref={fileInputRef} type="file" hidden onChange={(event) => void handleAttachmentChange(event)} />
        </div>
        <div className="itsm-stack" style={{ marginTop: 16 }}>
          {attachments.length === 0 ? <span className="itsm-empty">Nenhum anexo registrado.</span> : null}
          {attachments.map((attachment) => (
            <div key={attachment.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontWeight: 600 }}>{attachment.originalFileName}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                  {attachment.category} | {attachment.mimeType} | {(attachment.sizeBytes / 1024).toFixed(1)} KB
                </div>
                <div style={{ color: 'var(--text-soft)', fontSize: '0.76rem' }}>{actorLabel(attachment.uploader)} • {formatDateTime(attachment.createdAt)}</div>
              </div>
              <a href={attachment.downloadUrl} target="_blank" rel="noreferrer">Abrir</a>
            </div>
          ))}
        </div>
      </Card>

      <div className="itsm-section-grid itsm-animate-in itsm-animate-delay-4">
        <Card className="itsm-panel" title="Incidentes">
          <form onSubmit={handleIncidentSubmit} className="itsm-stack">
            <Input label="Titulo" value={incidentForm.title} onChange={(e) => setIncidentForm((current) => ({ ...current, title: e.target.value }))} />
            <Input label="Codigo do incidente" value={incidentForm.incidentCode} onChange={(e) => setIncidentForm((current) => ({ ...current, incidentCode: e.target.value }))} />
            <Input label="OS relacionada" value={incidentForm.serviceOrderId} onChange={(e) => setIncidentForm((current) => ({ ...current, serviceOrderId: e.target.value }))} />
            <div className="field">
              <label htmlFor="incidentDescription">Descricao</label>
              <textarea id="incidentDescription" rows={3} value={incidentForm.description} onChange={(e) => setIncidentForm((current) => ({ ...current, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button className="itsm-action-btn" type="submit" disabled={createIncidentMutation.isPending}>Vincular</Button>
            </div>
          </form>
          <div className="itsm-stack" style={{ marginTop: 16 }}>
            {incidents.length === 0 ? <span className="itsm-empty">Nenhum incidente vinculado.</span> : null}
            {incidents.map((incident) => (
              <div key={incident.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ fontWeight: 600 }}>{incident.title}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{incident.incidentCode ?? 'Sem codigo'} • {incident.source ?? 'MANUAL'}</div>
                <div style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>{incident.description ?? '-'}</div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="itsm-panel" title="Planos de acao">
          <form onSubmit={handleActionSubmit} className="itsm-stack">
            <Input label="Titulo" value={actionForm.title} onChange={(e) => setActionForm((current) => ({ ...current, title: e.target.value }))} />
            <Input label="Responsavel (ID)" value={actionForm.ownerId} onChange={(e) => setActionForm((current) => ({ ...current, ownerId: e.target.value }))} />
            <Input label="Prazo" type="datetime-local" value={actionForm.dueAt} onChange={(e) => setActionForm((current) => ({ ...current, dueAt: e.target.value }))} />
            <Select label="Status" value={actionForm.status} onChange={(e) => setActionForm((current) => ({ ...current, status: e.target.value as ProblemActionStatus }))} options={actionStatusOptions} />
            <div className="field">
              <label htmlFor="actionDescription">Descricao</label>
              <textarea id="actionDescription" rows={3} value={actionForm.description} onChange={(e) => setActionForm((current) => ({ ...current, description: e.target.value }))} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button className="itsm-action-btn" type="submit" disabled={createActionMutation.isPending}>Criar acao</Button>
            </div>
          </form>
          <div className="itsm-stack" style={{ marginTop: 16 }}>
            {actions.length === 0 ? <span className="itsm-empty">Nenhum plano de acao.</span> : null}
            {actions.map((action) => (
              <div key={action.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
                <div style={{ fontWeight: 600 }}>{action.title}</div>
                <div style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>{action.description}</div>
                <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>
                  {action.owner?.name ?? '-'} • {action.status} {action.dueAt ? `• ${formatDateTime(action.dueAt)}` : ''}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="itsm-panel itsm-animate-in" title="Riscos">
        <form onSubmit={handleRiskSubmit} className="itsm-stack">
          <div style={{ display: 'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <Input label="Titulo" value={riskForm.title} onChange={(e) => setRiskForm((current) => ({ ...current, title: e.target.value }))} />
            <Input label="Responsavel (ID)" value={riskForm.ownerId} onChange={(e) => setRiskForm((current) => ({ ...current, ownerId: e.target.value }))} />
            <Select
              label="Severidade"
              value={riskForm.severity}
              onChange={(e) => setRiskForm((current) => ({ ...current, severity: e.target.value as Priority }))}
              options={[
                { value: 'LOW', label: 'Baixa' },
                { value: 'MEDIUM', label: 'Media' },
                { value: 'HIGH', label: 'Alta' },
                { value: 'CRITICAL', label: 'Critica' }
              ]}
            />
          </div>
          <div className="field">
            <label htmlFor="riskDescription">Descricao</label>
            <textarea id="riskDescription" rows={3} value={riskForm.description} onChange={(e) => setRiskForm((current) => ({ ...current, description: e.target.value }))} />
          </div>
          <div className="field">
            <label htmlFor="riskMitigation">Mitigacao</label>
            <textarea id="riskMitigation" rows={3} value={riskForm.mitigation} onChange={(e) => setRiskForm((current) => ({ ...current, mitigation: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button className="itsm-action-btn" type="submit" disabled={createRiskMutation.isPending}>Registrar risco</Button>
          </div>
        </form>
        <div className="itsm-stack" style={{ marginTop: 16 }}>
          {risks.length === 0 ? <span className="itsm-empty">Nenhum risco registrado.</span> : null}
          {risks.map((risk) => (
            <div key={risk.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ fontWeight: 600 }}>{risk.title}</div>
              <div style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>{risk.description}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>{risk.owner?.name ?? '-'} • {risk.severity} • {risk.status}</div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="itsm-panel itsm-animate-in" title="Linha do tempo">
        <div style={{ display: 'grid', gap: 10 }}>
          {timeline.length === 0 ? <span style={{ color: 'var(--text-muted)' }}>Sem atividade registrada.</span> : null}
          {timeline.map((entry) => (
            <div key={`${entry.kind}-${entry.id}`} style={{ paddingBottom: 10, borderBottom: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                <strong>{entry.title}</strong>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.76rem' }}>{formatDateTime(entry.createdAt)}</span>
              </div>
              <div style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>{entry.description ?? ''}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{entry.kind} • {actorLabel(entry.actor)}</div>
            </div>
          ))}
        </div>
      </Card>
    </section>
  );
}

export default ProblemDetailPage;
