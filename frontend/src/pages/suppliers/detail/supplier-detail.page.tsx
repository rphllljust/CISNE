import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, PencilLine, Trash2 } from 'lucide-react';

import {
  type CreateSupplierContractInput,
  type SupplierContractStatus,
  useCreateSupplierContract,
  useDeleteSupplier,
  useSupplierById
} from '@/features/suppliers/api/suppliers.api';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime, formatDate } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

const contractStatusTone: Record<SupplierContractStatus, 'gray' | 'blue' | 'green' | 'orange' | 'red'> = {
  DRAFT: 'gray',
  ACTIVE: 'green',
  SUSPENDED: 'orange',
  EXPIRED: 'red',
  CANCELED: 'red'
};

function formatCurrency(value: number | string): string {
  const parsed = typeof value === 'string' ? Number(value) : value;
  return Number.isFinite(parsed)
    ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(parsed)
    : '-';
}

function isContractActive(endDate?: string | null): boolean {
  return !endDate || new Date(endDate) > new Date();
}

export function SupplierDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);

  const supplierQuery = useSupplierById(id);
  const deleteSupplier = useDeleteSupplier();
  const createSupplierContract = useCreateSupplierContract();

  const [showDelete, setShowDelete] = useState(false);
  const [showContract, setShowContract] = useState(false);
  const [contractForm, setContractForm] = useState<Omit<CreateSupplierContractInput, 'supplierId'>>({
    contractCode: '',
    title: '',
    status: 'DRAFT',
    startDate: '',
    endDate: '',
    monthlyValue: undefined,
    renewalAlertDays: 30,
    notes: ''
  });

  const supplier = supplierQuery.data;
  const activeContracts = useMemo(() => supplier?.contracts?.filter((contract) => isContractActive(contract.endDate)) ?? [], [supplier]);

  async function handleDelete(): Promise<void> {
    await deleteSupplier.mutateAsync(id);
    setShowDelete(false);
    pushToast({ type: 'success', message: 'Fornecedor excluido com sucesso.' });
    void navigate(appRoutes.suppliers);
  }

  async function handleCreateContract(): Promise<void> {
    await createSupplierContract.mutateAsync({
      supplierId: id,
      ...contractForm,
      endDate: contractForm.endDate || undefined,
      monthlyValue: contractForm.monthlyValue ?? undefined,
      notes: contractForm.notes?.trim() || undefined
    });

    setShowContract(false);
    setContractForm({
      contractCode: '',
      title: '',
      status: 'DRAFT',
      startDate: '',
      endDate: '',
      monthlyValue: undefined,
      renewalAlertDays: 30,
      notes: ''
    });
    pushToast({ type: 'success', message: 'Contrato adicionado ao fornecedor.' });
    void supplierQuery.refetch();
  }

  if (supplierQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <Skeleton height={240} />
      </section>
    );
  }

  if (supplierQuery.isError || !supplier) {
    return (
      <section className="page-grid">
        <Alert
          variant="danger"
          title="Fornecedor nao encontrado"
          message={getApiErrorMessage(supplierQuery.error)}
          action={<Button variant="secondary" onClick={() => void navigate(appRoutes.suppliers)}>Voltar</Button>}
        />
      </section>
    );
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="Procurement"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Fornecedores', to: appRoutes.suppliers },
              { label: supplier.name }
            ]}
          />
        }
        title={supplier.name}
        subtitle={supplier.legalName ?? `CPF/CNPJ: ${supplier.taxId}`}
        actions={
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <StatusBadge label={supplier.active ? 'Ativo' : 'Inativo'} tone={supplier.active ? 'green' : 'gray'} />
            <Button size="sm" variant="secondary" onClick={() => void navigate(`${appRoutes.suppliers}/${id}/edit`)}>
              <PencilLine size={14} style={{ marginRight: 6 }} />
              Editar
            </Button>
            <Button size="sm" variant="danger" onClick={() => setShowDelete(true)}>
              <Trash2 size={14} style={{ marginRight: 6 }} />
              Excluir
            </Button>
            <Button size="sm" onClick={() => setShowContract(true)}>
              <CalendarPlus size={14} style={{ marginRight: 6 }} />
              Adicionar contrato
            </Button>
          </div>
        }
      />

      <div className="detail-grid">
        <Card>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>DADOS CADASTRAIS</h3>
          <dl className="detail-fields">
            {[
              ['Razao social / Nome fantasia', supplier.name],
              ['Nome fantasia', supplier.legalName],
              ['CPF/CNPJ', supplier.taxId],
              ['Contato principal', supplier.contactName],
              ['E-mail', supplier.email],
              ['Telefone', supplier.phone],
              ['Status', supplier.active ? 'Ativo' : 'Inativo'],
              ['Atualizado em', formatDateTime(supplier.updatedAt)]
            ].map(([label, value]) =>
              value ? (
                <div key={String(label)} className="detail-field">
                  <dt className="detail-field-label">{label}</dt>
                  <dd className="detail-field-value">{label === 'Status' ? <StatusBadge label={String(value)} tone={supplier.active ? 'green' : 'gray'} /> : value}</dd>
                </div>
              ) : null
            )}
          </dl>
        </Card>

        <Card>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>RESUMO</h3>
          <dl className="detail-fields">
            <div className="detail-field">
              <dt className="detail-field-label">Contratos</dt>
              <dd className="detail-field-value">{supplier.contracts?.length ?? 0}</dd>
            </div>
            <div className="detail-field">
              <dt className="detail-field-label">Contratos ativos</dt>
              <dd className="detail-field-value">{activeContracts.length}</dd>
            </div>
            <div className="detail-field">
              <dt className="detail-field-label">Ativos vinculados</dt>
              <dd className="detail-field-value">{supplier.assets?.length ?? 0}</dd>
            </div>
            <div className="detail-field">
              <dt className="detail-field-label">Criado em</dt>
              <dd className="detail-field-value">{formatDateTime(supplier.createdAt)}</dd>
            </div>
          </dl>
          {supplier.notes ? (
            <>
              <hr className="section-divider" />
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>OBSERVACOES</h4>
              <p style={{ color: 'var(--text-soft)', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line' }}>{supplier.notes}</p>
            </>
          ) : null}
        </Card>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--text-muted)' }}>CONTRATOS</h3>
          <Button size="sm" variant="secondary" onClick={() => setShowContract(true)}>
            <CalendarPlus size={14} style={{ marginRight: 6 }} />
            Novo contrato
          </Button>
        </div>

        {!supplier.contracts?.length ? (
          <EmptyState
            title="Sem contratos"
            description="Ainda nao ha contratos cadastrados para este fornecedor."
            action={
              <Button size="sm" onClick={() => setShowContract(true)}>
                Adicionar contrato
              </Button>
            }
          />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {supplier.contracts.map((contract) => (
              <div
                key={contract.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '0.75rem',
                  padding: '0.9rem',
                  background: 'var(--surface-soft)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                <div style={{ display: 'grid', gap: '0.35rem' }}>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: '0.875rem' }}>{contract.title}</strong>
                    <StatusBadge label={contract.status} tone={contractStatusTone[contract.status]} />
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{contract.contractCode}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
                    Início: {formatDate(contract.startDate)}
                    {contract.endDate ? ` • Fim: ${formatDate(contract.endDate)}` : ''}
                  </div>
                  {contract.notes ? <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-soft)' }}>{contract.notes}</p> : null}
                </div>
                <div style={{ textAlign: 'right', display: 'grid', gap: '0.35rem' }}>
                  {contract.monthlyValue != null ? <strong>{formatCurrency(contract.monthlyValue)}</strong> : null}
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Alertas: {contract.renewalAlertDays} dias
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal
        open={showContract}
        title="Adicionar contrato"
        onClose={() => setShowContract(false)}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <Input label="Numero do contrato *" value={contractForm.contractCode} onChange={(e) => setContractForm((f) => ({ ...f, contractCode: e.target.value }))} />
            <Input label="Objeto / titulo *" value={contractForm.title} onChange={(e) => setContractForm((f) => ({ ...f, title: e.target.value }))} />
            <Input label="Data de inicio *" type="datetime-local" value={contractForm.startDate} onChange={(e) => setContractForm((f) => ({ ...f, startDate: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Input label="Data de termino" type="datetime-local" value={contractForm.endDate ?? ''} onChange={(e) => setContractForm((f) => ({ ...f, endDate: e.target.value }))} />
            <Input label="Valor mensal" type="number" min="0" step="0.01" value={contractForm.monthlyValue ?? ''} onChange={(e) => setContractForm((f) => ({ ...f, monthlyValue: e.target.value ? Number(e.target.value) : undefined }))} />
            <Input label="Alerta renovacao (dias)" type="number" min="1" max="180" value={contractForm.renewalAlertDays} onChange={(e) => setContractForm((f) => ({ ...f, renewalAlertDays: Number(e.target.value) }))} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>Observacoes</label>
            <textarea
              rows={4}
              value={contractForm.notes ?? ''}
              onChange={(e) => setContractForm((f) => ({ ...f, notes: e.target.value }))}
              style={{
                width: '100%',
                minHeight: 120,
                padding: '0.75rem',
                borderRadius: '0.5rem',
                border: '1px solid var(--border)',
                background: 'var(--surface)',
                color: 'var(--text)',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {createSupplierContract.isError ? <Alert variant="danger" message={getApiErrorMessage(createSupplierContract.error)} /> : null}

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setShowContract(false)} disabled={createSupplierContract.isPending}>
              Cancelar
            </Button>
            <Button
              onClick={() => void handleCreateContract()}
              disabled={
                createSupplierContract.isPending ||
                !contractForm.contractCode ||
                !contractForm.title ||
                !contractForm.startDate
              }
            >
              {createSupplierContract.isPending ? 'Salvando...' : 'Adicionar contrato'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={showDelete}
        title="Excluir fornecedor"
        onClose={() => setShowDelete(false)}
      >
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.6 }}>
            Essa acao remove o fornecedor da operacao. O historico e os contratos continuam preservados por exclusao logica.
          </p>
          {deleteSupplier.isError ? <Alert variant="danger" message={getApiErrorMessage(deleteSupplier.error)} /> : null}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setShowDelete(false)} disabled={deleteSupplier.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDelete()} disabled={deleteSupplier.isPending}>
              {deleteSupplier.isPending ? 'Excluindo...' : 'Excluir fornecedor'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
