import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, PencilLine, Trash2 } from 'lucide-react';

import {
  type CreateSupplierContractInput,
  type SupplierBankAccount,
  type SupplierContact,
  type SupplierContractStatus,
  type SupplierDocument,
  type SupplierHistoryEntry,
  type SupplierOperationalLink,
  type SupplierStatus,
  useCreateSupplierContract,
  useDeleteSupplier,
  useSupplierBankAccounts,
  useSupplierContacts,
  useSupplierDocuments,
  useSupplierHistory,
  useSupplierOperationalLinks,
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

const supplierStatusTone: Record<SupplierStatus, 'gray' | 'blue' | 'green' | 'orange' | 'red'> = {
  ACTIVE: 'green',
  INACTIVE: 'gray',
  BLOCKED: 'red',
  UNDER_REVIEW: 'blue',
  PENDING_DOCUMENTS: 'orange',
  CONTRACT_EXPIRED: 'red',
  HOMOLOGATED: 'green',
  NOT_HOMOLOGATED: 'gray'
};

const documentStatusTone: Record<SupplierDocument['status'], 'gray' | 'blue' | 'green' | 'orange' | 'red'> = {
  PENDING: 'orange',
  VALID: 'green',
  EXPIRED: 'red',
  REJECTED: 'gray'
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

function SectionTitle({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>{children}</h3>;
}

function DetailList({
  items
}: {
  items: Array<[string, React.ReactNode]>;
}): React.JSX.Element {
  return (
    <dl className="detail-fields">
      {items.map(([label, value]) =>
        value ? (
          <div key={label} className="detail-field">
            <dt className="detail-field-label">{label}</dt>
            <dd className="detail-field-value">{value}</dd>
          </div>
        ) : null
      )}
    </dl>
  );
}

function ContactCard({ contact }: { contact: SupplierContact }): React.JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        gap: '0.35rem',
        padding: '0.9rem',
        background: 'var(--surface-soft)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '0.875rem' }}>{contact.name}</strong>
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {contact.isPrimary ? <StatusBadge label="Principal" tone="green" /> : null}
          <StatusBadge label={contact.active ? 'Ativo' : 'Inativo'} tone={contact.active ? 'green' : 'gray'} />
        </div>
      </div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
        {[contact.role, contact.department].filter(Boolean).join(' • ') || 'Sem funcao cadastrada'}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        {contact.phone ?? '-'}
        {contact.whatsapp ? ` | WhatsApp: ${contact.whatsapp}` : ''}
      </div>
      {contact.email ? <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{contact.email}</div> : null}
      {contact.notes ? <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-soft)' }}>{contact.notes}</p> : null}
    </div>
  );
}

function BankAccountCard({ bankAccount }: { bankAccount: SupplierBankAccount }): React.JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        gap: '0.35rem',
        padding: '0.9rem',
        background: 'var(--surface-soft)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '0.875rem' }}>{bankAccount.bankName}</strong>
        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
          {bankAccount.isPrimary ? <StatusBadge label="Principal" tone="green" /> : null}
          <StatusBadge label={bankAccount.active ? 'Ativa' : 'Inativa'} tone={bankAccount.active ? 'green' : 'gray'} />
        </div>
      </div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
        Ag: {bankAccount.branch ?? '-'} | Conta: {bankAccount.accountNumber}
        {bankAccount.accountDigit ? `-${bankAccount.accountDigit}` : ''}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        Tipo: {bankAccount.accountType}
        {bankAccount.pixKey ? ` | PIX: ${bankAccount.pixKey}` : ''}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        Favorecido: {bankAccount.holderName}
        {bankAccount.holderTaxId ? ` | Documento: ${bankAccount.holderTaxId}` : ''}
      </div>
      {bankAccount.notes ? <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-soft)' }}>{bankAccount.notes}</p> : null}
    </div>
  );
}

function DocumentCard({ document }: { document: SupplierDocument }): React.JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        gap: '0.35rem',
        padding: '0.9rem',
        background: 'var(--surface-soft)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '0.875rem' }}>{document.documentType}</strong>
        <StatusBadge label={document.status} tone={documentStatusTone[document.status]} />
      </div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>{document.documentNumber ?? 'Sem numero cadastrado'}</div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        Emitido: {document.issuedAt ? formatDate(document.issuedAt) : '-'}
        {document.expiresAt ? ` | Validade: ${formatDate(document.expiresAt)}` : ''}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        Verificado: {document.verifiedAt ? formatDateTime(document.verifiedAt) : '-'}
      </div>
      {document.attachment ? (
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          Anexo: {document.attachment.originalName ?? document.attachment.filename ?? document.attachment.id}
        </div>
      ) : null}
      {document.notes ? <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-soft)' }}>{document.notes}</p> : null}
    </div>
  );
}

function OperationalLinkCard({ link }: { link: SupplierOperationalLink }): React.JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        gap: '0.35rem',
        padding: '0.9rem',
        background: 'var(--surface-soft)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '0.875rem' }}>{link.linkType}</strong>
        <StatusBadge label={link.active ? 'Ativo' : 'Inativo'} tone={link.active ? 'green' : 'gray'} />
      </div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
        {link.referenceName ?? link.referenceCode ?? link.referenceId ?? 'Vinculo sem referencia'}
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        {link.referenceCode ? `Codigo: ${link.referenceCode}` : ''}
        {link.referenceId ? `${link.referenceCode ? ' | ' : ''}ID: ${link.referenceId}` : ''}
      </div>
      {link.notes ? <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-soft)' }}>{link.notes}</p> : null}
    </div>
  );
}

function HistoryCard({ history }: { history: SupplierHistoryEntry }): React.JSX.Element {
  return (
    <div
      style={{
        display: 'grid',
        gap: '0.35rem',
        padding: '0.9rem',
        background: 'var(--surface-soft)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
        <strong style={{ fontSize: '0.875rem' }}>{history.title}</strong>
        <StatusBadge label={history.actionType} tone="blue" />
      </div>
      {history.description ? <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>{history.description}</div> : null}
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
        {formatDateTime(history.createdAt)} {history.actorId ? `| ${history.actorId}` : ''}
      </div>
      {history.metadata ? (
        <pre
          style={{
            margin: 0,
            padding: '0.75rem',
            borderRadius: '0.5rem',
            background: 'var(--surface)',
            border: '1px solid var(--border)',
            fontSize: '0.75rem',
            overflowX: 'auto',
            whiteSpace: 'pre-wrap'
          }}
        >
          {JSON.stringify(history.metadata, null, 2)}
        </pre>
      ) : null}
    </div>
  );
}

export function SupplierDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);

  const supplierQuery = useSupplierById(id);
  const contactsQuery = useSupplierContacts(id);
  const bankAccountsQuery = useSupplierBankAccounts(id);
  const documentsQuery = useSupplierDocuments(id);
  const linksQuery = useSupplierOperationalLinks(id);
  const historyQuery = useSupplierHistory(id);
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
            <StatusBadge label={supplier.status} tone={supplierStatusTone[supplier.status]} />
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
          <SectionTitle>DADOS CADASTRAIS</SectionTitle>
          <DetailList
            items={[
              ['Razao social / Nome fantasia', supplier.name],
              ['Nome fantasia', supplier.legalName],
              ['CPF/CNPJ', supplier.taxId],
              ['Contato principal', supplier.contactName],
              ['E-mail', supplier.email],
              ['Telefone', supplier.phone],
              ['Status', <StatusBadge key="status" label={supplier.status} tone={supplierStatusTone[supplier.status]} />],
              ['Ativo', <StatusBadge key="active" label={supplier.active ? 'Ativo' : 'Inativo'} tone={supplier.active ? 'green' : 'gray'} />],
              ['Atualizado em', formatDateTime(supplier.updatedAt)]
            ]}
          />
        </Card>

        <Card>
          <SectionTitle>RESUMO</SectionTitle>
          <DetailList
            items={[
              ['Contratos', supplier._count?.contracts ?? supplier.contracts?.length ?? 0],
              ['Contratos ativos', activeContracts.length],
              ['Contatos', supplier._count?.contacts ?? contactsQuery.data?.length ?? 0],
              ['Contas bancarias', supplier._count?.bankAccounts ?? bankAccountsQuery.data?.length ?? 0],
              ['Documentos', supplier._count?.documents ?? documentsQuery.data?.length ?? 0],
              ['Vinculos operacionais', supplier._count?.operationalLinks ?? linksQuery.data?.length ?? 0],
              ['Historico', supplier._count?.history ?? historyQuery.data?.length ?? 0],
              ['Ativos vinculados', supplier._count?.assets ?? supplier.assets?.length ?? 0],
              ['Criado em', formatDateTime(supplier.createdAt)]
            ]}
          />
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
                    Inicio: {formatDate(contract.startDate)}
                    {contract.endDate ? ` | Fim: ${formatDate(contract.endDate)}` : ''}
                  </div>
                  {contract.notes ? <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-soft)' }}>{contract.notes}</p> : null}
                </div>
                <div style={{ textAlign: 'right', display: 'grid', gap: '0.35rem' }}>
                  {contract.monthlyValue != null ? <strong>{formatCurrency(contract.monthlyValue)}</strong> : null}
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Alertas: {contract.renewalAlertDays} dias</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>CONTATOS</SectionTitle>
        {contactsQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(contactsQuery.error)} /> : null}
        {contactsQuery.isLoading ? <Skeleton height={120} /> : null}
        {!contactsQuery.isLoading && !(contactsQuery.data?.length ?? 0) ? (
          <EmptyState title="Sem contatos" description="Nenhum contato foi cadastrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {contactsQuery.data?.map((contact) => (
              <ContactCard key={contact.id} contact={contact} />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>DADOS BANCARIOS</SectionTitle>
        {bankAccountsQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(bankAccountsQuery.error)} /> : null}
        {bankAccountsQuery.isLoading ? <Skeleton height={120} /> : null}
        {!bankAccountsQuery.isLoading && !(bankAccountsQuery.data?.length ?? 0) ? (
          <EmptyState title="Sem contas bancarias" description="Nenhuma conta bancaria foi cadastrada para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {bankAccountsQuery.data?.map((bankAccount) => (
              <BankAccountCard key={bankAccount.id} bankAccount={bankAccount} />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>DOCUMENTOS</SectionTitle>
        {documentsQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(documentsQuery.error)} /> : null}
        {documentsQuery.isLoading ? <Skeleton height={120} /> : null}
        {!documentsQuery.isLoading && !(documentsQuery.data?.length ?? 0) ? (
          <EmptyState title="Sem documentos" description="Nenhum documento foi cadastrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {documentsQuery.data?.map((document) => (
              <DocumentCard key={document.id} document={document} />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>VINCULOS OPERACIONAIS</SectionTitle>
        {linksQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(linksQuery.error)} /> : null}
        {linksQuery.isLoading ? <Skeleton height={120} /> : null}
        {!linksQuery.isLoading && !(linksQuery.data?.length ?? 0) ? (
          <EmptyState title="Sem vinculos" description="Nenhum vinculo operacional foi cadastrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {linksQuery.data?.map((link) => (
              <OperationalLinkCard key={link.id} link={link} />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>HISTORICO</SectionTitle>
        {historyQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(historyQuery.error)} /> : null}
        {historyQuery.isLoading ? <Skeleton height={120} /> : null}
        {!historyQuery.isLoading && !(historyQuery.data?.length ?? 0) ? (
          <EmptyState title="Sem historico" description="Nenhum evento foi registrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {historyQuery.data?.map((entry) => (
              <HistoryCard key={entry.id} history={entry} />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>ATIVOS VINCULADOS</SectionTitle>
        {!supplier.assets?.length ? (
          <EmptyState title="Sem ativos vinculados" description="Ainda nao existem ativos associados a este fornecedor." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {supplier.assets.map((asset) => (
              <div
                key={asset.id}
                style={{
                  display: 'grid',
                  gap: '0.35rem',
                  padding: '0.9rem',
                  background: 'var(--surface-soft)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-md)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.875rem' }}>{asset.name}</strong>
                  <StatusBadge label={asset.status} tone={asset.active ? 'green' : 'gray'} />
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                  {asset.code}
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{formatDateTime(asset.createdAt)}</div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={showContract} title="Adicionar contrato" onClose={() => setShowContract(false)}>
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
              disabled={createSupplierContract.isPending || !contractForm.contractCode || !contractForm.title || !contractForm.startDate}
            >
              {createSupplierContract.isPending ? 'Salvando...' : 'Adicionar contrato'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showDelete} title="Excluir fornecedor" onClose={() => setShowDelete(false)}>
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
