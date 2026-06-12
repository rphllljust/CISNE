import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CalendarPlus, PencilLine, Plus, Trash2 } from 'lucide-react';

import {
  type CreateSupplierBankAccountInput,
  type CreateSupplierContactInput,
  type CreateSupplierContractInput,
  type CreateSupplierDocumentInput,
  type CreateSupplierOperationalLinkInput,
  type SupplierBankAccount,
  type SupplierContact,
  type SupplierContract,
  type SupplierContractStatus,
  type SupplierDocument,
  type SupplierHistoryEntry,
  type SupplierOperationalLink,
  type SupplierStatus,
  useCreateSupplierBankAccount,
  useCreateSupplierContact,
  useCreateSupplierContract,
  useCreateSupplierDocument,
  useCreateSupplierOperationalLink,
  useDeleteSupplier,
  useDeleteSupplierDocument,
  useDeleteSupplierBankAccount,
  useDeleteSupplierContact,
  useDeleteSupplierOperationalLink,
  useSupplierBankAccounts,
  useSupplierContacts,
  useSupplierDocuments,
  useSupplierHistory,
  useSupplierOperationalLinks,
  useSupplierById,
  useUpdateSupplierBankAccount,
  useUpdateSupplierContact,
  useUpdateSupplierDocument,
  useUpdateSupplierOperationalLink
} from '@/features/suppliers/api/suppliers.api';
import { useAuthStore } from '@/features/auth/model';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDate, formatDateTime } from '@/shared/lib/date';
import {
  Alert,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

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

const contractStatusTone: Record<SupplierContractStatus, 'gray' | 'blue' | 'green' | 'orange' | 'red'> = {
  DRAFT: 'gray',
  ACTIVE: 'green',
  SUSPENDED: 'orange',
  EXPIRED: 'red',
  CANCELED: 'red'
};

const documentStatusTone: Record<SupplierDocument['status'], 'gray' | 'blue' | 'green' | 'orange' | 'red'> = {
  PENDING: 'orange',
  VALID: 'green',
  EXPIRED: 'red',
  REJECTED: 'gray'
};

const bankAccountTypeLabel: Record<SupplierBankAccount['accountType'], string> = {
  CHECKING: 'Corrente',
  SAVINGS: 'Poupanca',
  PAYMENT: 'Pagamento',
  DIGITAL: 'Digital',
  OTHER: 'Outro'
};

const linkTypeLabel: Record<SupplierOperationalLink['linkType'], string> = {
  SERVICE_ORDER: 'Ordem de servico',
  ASSET: 'Ativo',
  MAINTENANCE: 'Manutencao',
  INVOICE: 'Fatura',
  PAYABLE_ACCOUNT: 'Conta a pagar',
  CONTRACT: 'Contrato',
  PURCHASE: 'Compra',
  COST_CENTER: 'Centro de custo',
  PROJECT: 'Projeto',
  INTERNAL_RESPONSIBLE: 'Responsavel interno'
};

const documentTypeLabel: Record<SupplierDocument['documentType'], string> = {
  SOCIAL_CONTRACT: 'Contrato social',
  CNPJ_CARD: 'Cartao CNPJ',
  NEGATIVE_CERTIFICATE: 'Certidao negativa',
  BANK_PROOF: 'Comprovante bancario',
  ID_DOCUMENT: 'Documento de identidade',
  ADDRESS_PROOF: 'Comprovante de endereco',
  COMMERCIAL_PROPOSAL: 'Proposta comercial',
  CONTRACT: 'Contrato',
  INVOICE: 'Nota fiscal',
  LICENSE: 'Licenca',
  OTHER: 'Outro'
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

function toDateInput(value?: string | null): string {
  if (!value) {
    return '';
  }
  return value.slice(0, 16);
}

function hasManageAccess(roles: string[]): boolean {
  return roles.includes('SUPER_ADMIN') || roles.includes('OPERATIONS_MANAGER');
}

function SectionTitle({ children }: { children: React.ReactNode }): React.JSX.Element {
  return <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '1rem', color: 'var(--text-muted)' }}>{children}</h3>;
}

function SupplierFieldList({ items }: { items: Array<[string, React.ReactNode]> }): React.JSX.Element {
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

function RowActions({
  canManage,
  onEdit,
  onDelete
}: {
  canManage: boolean;
  onEdit: () => void;
  onDelete: () => void;
}): React.JSX.Element {
  if (!canManage) {
    return <></>;
  }

  return (
    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
      <Button size="sm" variant="secondary" onClick={onEdit}>
        <PencilLine size={14} style={{ marginRight: 6 }} />
        Editar
      </Button>
      <Button size="sm" variant="danger" onClick={onDelete}>
        <Trash2 size={14} style={{ marginRight: 6 }} />
        Excluir
      </Button>
    </div>
  );
}

function CardRow({
  title,
  subtitle,
  badges,
  meta,
  actions
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  badges?: React.ReactNode;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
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
          <strong style={{ fontSize: '0.875rem' }}>{title}</strong>
          {badges}
        </div>
        {subtitle ? <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>{subtitle}</div> : null}
        {meta ? <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{meta}</div> : null}
      </div>
      {actions}
    </div>
  );
}

export function SupplierDetailPage(): React.JSX.Element {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const user = useAuthStore((state) => state.user);
  const canManage = hasManageAccess(user?.roles ?? []);

  const supplierQuery = useSupplierById(id);
  const contactsQuery = useSupplierContacts(id);
  const bankAccountsQuery = useSupplierBankAccounts(id);
  const documentsQuery = useSupplierDocuments(id);
  const linksQuery = useSupplierOperationalLinks(id);
  const historyQuery = useSupplierHistory(id);
  const deleteSupplier = useDeleteSupplier();
  const createSupplierContract = useCreateSupplierContract();
  const createContact = useCreateSupplierContact();
  const updateContact = useUpdateSupplierContact();
  const deleteContact = useDeleteSupplierContact();
  const createBankAccount = useCreateSupplierBankAccount();
  const updateBankAccount = useUpdateSupplierBankAccount();
  const deleteBankAccount = useDeleteSupplierBankAccount();
  const createDocument = useCreateSupplierDocument();
  const updateDocument = useUpdateSupplierDocument();
  const deleteDocument = useDeleteSupplierDocument();
  const createLink = useCreateSupplierOperationalLink();
  const updateLink = useUpdateSupplierOperationalLink();
  const deleteLink = useDeleteSupplierOperationalLink();

  const supplier = supplierQuery.data;

  const activeContracts = useMemo(
    () => supplier?.contracts?.filter((contract) => isContractActive(contract.endDate)) ?? [],
    [supplier]
  );

  const [showDeleteSupplier, setShowDeleteSupplier] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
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

  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<SupplierContact | null>(null);
  const [contactForm, setContactForm] = useState<CreateSupplierContactInput>({
    name: '',
    role: '',
    department: '',
    phone: '',
    whatsapp: '',
    email: '',
    isPrimary: false,
    active: true,
    notes: ''
  });
  const [contactToDelete, setContactToDelete] = useState<SupplierContact | null>(null);

  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBank, setEditingBank] = useState<SupplierBankAccount | null>(null);
  const [bankForm, setBankForm] = useState<CreateSupplierBankAccountInput>({
    bankCode: '',
    bankName: '',
    branch: '',
    accountNumber: '',
    accountDigit: '',
    accountType: 'CHECKING',
    pixKey: '',
    holderName: '',
    holderTaxId: '',
    isPrimary: false,
    active: true,
    notes: ''
  });
  const [bankToDelete, setBankToDelete] = useState<SupplierBankAccount | null>(null);

  const [documentModalOpen, setDocumentModalOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<SupplierDocument | null>(null);
  const [documentForm, setDocumentForm] = useState<CreateSupplierDocumentInput>({
    documentType: 'OTHER',
    attachmentId: '',
    status: 'PENDING',
    documentNumber: '',
    issuedAt: '',
    expiresAt: '',
    verifiedAt: '',
    uploadedById: '',
    verifiedById: '',
    notes: ''
  });
  const [documentToDelete, setDocumentToDelete] = useState<SupplierDocument | null>(null);

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [editingLink, setEditingLink] = useState<SupplierOperationalLink | null>(null);
  const [linkForm, setLinkForm] = useState<CreateSupplierOperationalLinkInput>({
    linkType: 'CONTRACT',
    referenceId: '',
    referenceCode: '',
    referenceName: '',
    notes: '',
    active: true
  });
  const [linkToDelete, setLinkToDelete] = useState<SupplierOperationalLink | null>(null);

  function resetContactForm(next?: SupplierContact | null): void {
    if (next) {
      setEditingContact(next);
      setContactForm({
        name: next.name,
        role: next.role ?? '',
        department: next.department ?? '',
        phone: next.phone ?? '',
        whatsapp: next.whatsapp ?? '',
        email: next.email ?? '',
        isPrimary: next.isPrimary,
        active: next.active,
        notes: next.notes ?? ''
      });
      return;
    }

    setEditingContact(null);
    setContactForm({
      name: '',
      role: '',
      department: '',
      phone: '',
      whatsapp: '',
      email: '',
      isPrimary: false,
      active: true,
      notes: ''
    });
  }

  function resetBankForm(next?: SupplierBankAccount | null): void {
    if (next) {
      setEditingBank(next);
      setBankForm({
        bankCode: next.bankCode ?? '',
        bankName: next.bankName,
        branch: next.branch ?? '',
        accountNumber: next.accountNumber,
        accountDigit: next.accountDigit ?? '',
        accountType: next.accountType,
        pixKey: next.pixKey ?? '',
        holderName: next.holderName,
        holderTaxId: next.holderTaxId ?? '',
        isPrimary: next.isPrimary,
        active: next.active,
        notes: next.notes ?? ''
      });
      return;
    }

    setEditingBank(null);
    setBankForm({
      bankCode: '',
      bankName: '',
      branch: '',
      accountNumber: '',
      accountDigit: '',
      accountType: 'CHECKING',
      pixKey: '',
      holderName: '',
      holderTaxId: '',
      isPrimary: false,
      active: true,
      notes: ''
    });
  }

  function resetDocumentForm(next?: SupplierDocument | null): void {
    if (next) {
      setEditingDocument(next);
      setDocumentForm({
        documentType: next.documentType,
        attachmentId: next.attachmentId ?? '',
        status: next.status,
        documentNumber: next.documentNumber ?? '',
        issuedAt: toDateInput(next.issuedAt),
        expiresAt: toDateInput(next.expiresAt),
        verifiedAt: toDateInput(next.verifiedAt),
        uploadedById: next.uploadedById ?? '',
        verifiedById: next.verifiedById ?? '',
        notes: next.notes ?? ''
      });
      return;
    }

    setEditingDocument(null);
    setDocumentForm({
      documentType: 'OTHER',
      attachmentId: '',
      status: 'PENDING',
      documentNumber: '',
      issuedAt: '',
      expiresAt: '',
      verifiedAt: '',
      uploadedById: '',
      verifiedById: '',
      notes: ''
    });
  }

  function resetLinkForm(next?: SupplierOperationalLink | null): void {
    if (next) {
      setEditingLink(next);
      setLinkForm({
        linkType: next.linkType,
        referenceId: next.referenceId ?? '',
        referenceCode: next.referenceCode ?? '',
        referenceName: next.referenceName ?? '',
        notes: next.notes ?? '',
        active: next.active
      });
      return;
    }

    setEditingLink(null);
    setLinkForm({
      linkType: 'CONTRACT',
      referenceId: '',
      referenceCode: '',
      referenceName: '',
      notes: '',
      active: true
    });
  }

  async function handleDeleteSupplier(): Promise<void> {
    await deleteSupplier.mutateAsync(id);
    pushToast({ type: 'success', message: 'Fornecedor excluido com sucesso.' });
    setShowDeleteSupplier(false);
    void navigate(appRoutes.suppliers);
  }

  async function handleSubmitContract(): Promise<void> {
    await createSupplierContract.mutateAsync({
      supplierId: id,
      ...contractForm,
      endDate: contractForm.endDate || undefined,
      monthlyValue: contractForm.monthlyValue ?? undefined,
      notes: contractForm.notes?.trim() || undefined
    });
    pushToast({ type: 'success', message: 'Contrato adicionado ao fornecedor.' });
    setShowContractModal(false);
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
    await supplierQuery.refetch();
  }

  async function handleSubmitContact(): Promise<void> {
    const payload = {
      ...contactForm,
      role: contactForm.role?.trim() || undefined,
      department: contactForm.department?.trim() || undefined,
      phone: contactForm.phone?.trim() || undefined,
      whatsapp: contactForm.whatsapp?.trim() || undefined,
      email: contactForm.email?.trim() || undefined,
      notes: contactForm.notes?.trim() || undefined
    };

    if (editingContact) {
      await updateContact.mutateAsync({ supplierId: id, contactId: editingContact.id, ...payload });
      pushToast({ type: 'success', message: 'Contato atualizado com sucesso.' });
    } else {
      await createContact.mutateAsync({ supplierId: id, ...payload });
      pushToast({ type: 'success', message: 'Contato criado com sucesso.' });
    }

    setContactModalOpen(false);
    resetContactForm();
    await contactsQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleDeleteContact(): Promise<void> {
    if (!contactToDelete) {
      return;
    }
    await deleteContact.mutateAsync({ supplierId: id, contactId: contactToDelete.id });
    pushToast({ type: 'success', message: 'Contato excluido com sucesso.' });
    setContactToDelete(null);
    await contactsQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleSubmitBank(): Promise<void> {
    const payload = {
      ...bankForm,
      bankCode: bankForm.bankCode?.trim() || undefined,
      branch: bankForm.branch?.trim() || undefined,
      accountDigit: bankForm.accountDigit?.trim() || undefined,
      pixKey: bankForm.pixKey?.trim() || undefined,
      holderTaxId: bankForm.holderTaxId?.trim() || undefined,
      notes: bankForm.notes?.trim() || undefined
    };

    if (editingBank) {
      await updateBankAccount.mutateAsync({ supplierId: id, bankAccountId: editingBank.id, ...payload });
      pushToast({ type: 'success', message: 'Conta bancaria atualizada com sucesso.' });
    } else {
      await createBankAccount.mutateAsync({ supplierId: id, ...payload });
      pushToast({ type: 'success', message: 'Conta bancaria criada com sucesso.' });
    }

    setBankModalOpen(false);
    resetBankForm();
    await bankAccountsQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleDeleteBank(): Promise<void> {
    if (!bankToDelete) {
      return;
    }
    await deleteBankAccount.mutateAsync({ supplierId: id, bankAccountId: bankToDelete.id });
    pushToast({ type: 'success', message: 'Conta bancaria excluida com sucesso.' });
    setBankToDelete(null);
    await bankAccountsQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleSubmitDocument(): Promise<void> {
    const payload = {
      ...documentForm,
      attachmentId: documentForm.attachmentId?.trim() || undefined,
      documentNumber: documentForm.documentNumber?.trim() || undefined,
      issuedAt: documentForm.issuedAt || undefined,
      expiresAt: documentForm.expiresAt || undefined,
      verifiedAt: documentForm.verifiedAt || undefined,
      uploadedById: documentForm.uploadedById?.trim() || undefined,
      verifiedById: documentForm.verifiedById?.trim() || undefined,
      notes: documentForm.notes?.trim() || undefined
    };

    if (editingDocument) {
      await updateDocument.mutateAsync({ supplierId: id, documentId: editingDocument.id, ...payload });
      pushToast({ type: 'success', message: 'Documento atualizado com sucesso.' });
    } else {
      await createDocument.mutateAsync({ supplierId: id, ...payload });
      pushToast({ type: 'success', message: 'Documento criado com sucesso.' });
    }

    setDocumentModalOpen(false);
    resetDocumentForm();
    await documentsQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleDeleteDocument(): Promise<void> {
    if (!documentToDelete) {
      return;
    }
    await deleteDocument.mutateAsync({ supplierId: id, documentId: documentToDelete.id });
    pushToast({ type: 'success', message: 'Documento excluido com sucesso.' });
    setDocumentToDelete(null);
    await documentsQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleSubmitLink(): Promise<void> {
    const payload = {
      ...linkForm,
      referenceId: linkForm.referenceId?.trim() || undefined,
      referenceCode: linkForm.referenceCode?.trim() || undefined,
      referenceName: linkForm.referenceName?.trim() || undefined,
      notes: linkForm.notes?.trim() || undefined
    };

    if (editingLink) {
      await updateLink.mutateAsync({ supplierId: id, linkId: editingLink.id, ...payload });
      pushToast({ type: 'success', message: 'Vinculo atualizado com sucesso.' });
    } else {
      await createLink.mutateAsync({ supplierId: id, ...payload });
      pushToast({ type: 'success', message: 'Vinculo criado com sucesso.' });
    }

    setLinkModalOpen(false);
    resetLinkForm();
    await linksQuery.refetch();
    await supplierQuery.refetch();
  }

  async function handleDeleteLink(): Promise<void> {
    if (!linkToDelete) {
      return;
    }
    await deleteLink.mutateAsync({ supplierId: id, linkId: linkToDelete.id });
    pushToast({ type: 'success', message: 'Vinculo excluido com sucesso.' });
    setLinkToDelete(null);
    await linksQuery.refetch();
    await supplierQuery.refetch();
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

  const rows = {
    contacts: contactsQuery.data ?? [],
    banks: bankAccountsQuery.data ?? [],
    documents: documentsQuery.data ?? [],
    links: linksQuery.data ?? [],
    history: historyQuery.data ?? []
  };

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
            {canManage ? (
              <>
                <Button size="sm" variant="secondary" onClick={() => void navigate(`${appRoutes.suppliers}/${id}/edit`)}>
                  <PencilLine size={14} style={{ marginRight: 6 }} />
                  Editar
                </Button>
                <Button size="sm" variant="danger" onClick={() => setShowDeleteSupplier(true)}>
                  <Trash2 size={14} style={{ marginRight: 6 }} />
                  Excluir
                </Button>
              </>
            ) : null}
            <Button size="sm" onClick={() => setShowContractModal(true)}>
              <CalendarPlus size={14} style={{ marginRight: 6 }} />
              Adicionar contrato
            </Button>
          </div>
        }
      />

      <div className="detail-grid">
        <Card>
          <SectionTitle>Dados cadastrais</SectionTitle>
          <SupplierFieldList
            items={[
              ['Razao social / Nome fantasia', supplier.name],
              ['Nome fantasia', supplier.legalName],
              ['CPF/CNPJ', supplier.taxId],
              ['Categoria', supplier.category],
              ['Tipo de fornecedor', supplier.supplierType],
              ['Cidade/UF', supplier.city && supplier.state ? `${supplier.city}/${supplier.state}` : supplier.city ?? supplier.state],
              ['Endereco', [supplier.street, supplier.number, supplier.complement].filter(Boolean).join(', ') || null],
              ['Contato principal', supplier.contactName],
              ['E-mail', supplier.email],
              ['Telefone', supplier.phone],
              ['Responsavel interno', supplier.responsibleInternal?.fullName ?? supplier.responsibleInternalId],
              ['Status', <StatusBadge key="status" label={supplier.status} tone={supplierStatusTone[supplier.status]} />],
              ['Ativo', <StatusBadge key="active" label={supplier.active ? 'Ativo' : 'Inativo'} tone={supplier.active ? 'green' : 'gray'} />],
              ['Atualizado em', formatDateTime(supplier.updatedAt)]
            ]}
          />
        </Card>

        <Card>
          <SectionTitle>Resumo</SectionTitle>
          <SupplierFieldList
            items={[
              ['Contratos', supplier._count?.contracts ?? supplier.contracts?.length ?? 0],
              ['Contratos ativos', activeContracts.length],
              ['Contatos', supplier._count?.contacts ?? rows.contacts.length],
              ['Contas bancarias', supplier._count?.bankAccounts ?? rows.banks.length],
              ['Documentos', supplier._count?.documents ?? rows.documents.length],
              ['Vinculos operacionais', supplier._count?.operationalLinks ?? rows.links.length],
              ['Historico', supplier._count?.history ?? rows.history.length],
              ['Ativos vinculados', supplier._count?.assets ?? supplier.assets?.length ?? 0],
              ['Criado em', formatDateTime(supplier.createdAt)]
            ]}
          />
          {supplier.notes ? (
            <>
              <hr className="section-divider" />
              <h4 style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: '0.5rem' }}>Observacoes</h4>
              <p style={{ color: 'var(--text-soft)', lineHeight: 1.6, margin: 0, whiteSpace: 'pre-line' }}>{supplier.notes}</p>
            </>
          ) : null}
        </Card>
      </div>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <SectionTitle>Contratos</SectionTitle>
          <Button size="sm" variant="secondary" onClick={() => setShowContractModal(true)}>
            <Plus size={14} style={{ marginRight: 6 }} />
            Novo contrato
          </Button>
        </div>
        {!supplier.contracts?.length ? (
          <EmptyState title="Sem contratos" description="Ainda nao ha contratos cadastrados para este fornecedor." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {supplier.contracts.map((contract: SupplierContract) => (
              <CardRow
                key={contract.id}
                title={contract.title}
                subtitle={contract.contractCode}
                badges={<StatusBadge label={contract.status} tone={contractStatusTone[contract.status]} />}
                meta={
                  <>
                    Inicio: {formatDate(contract.startDate)}
                    {contract.endDate ? ` | Fim: ${formatDate(contract.endDate)}` : ''}
                    {contract.monthlyValue != null ? ` | ${formatCurrency(contract.monthlyValue)}` : ''}
                    {contract.notes ? ` | ${contract.notes}` : ''}
                  </>
                }
                actions={<></>}
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <SectionTitle>Contatos</SectionTitle>
          {canManage ? (
            <Button
              size="sm"
              onClick={() => {
                resetContactForm();
                setContactModalOpen(true);
              }}
            >
              <Plus size={14} style={{ marginRight: 6 }} />
              Novo contato
            </Button>
          ) : null}
        </div>

        {contactsQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(contactsQuery.error)} /> : null}
        {contactsQuery.isLoading ? <Skeleton height={120} /> : null}
        {!contactsQuery.isLoading && rows.contacts.length === 0 ? (
          <EmptyState title="Sem contatos" description="Nenhum contato foi cadastrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {rows.contacts.map((contact) => (
              <CardRow
                key={contact.id}
                title={contact.name}
                subtitle={[contact.role, contact.department].filter(Boolean).join(' • ') || 'Sem tipo informado'}
                badges={
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {contact.isPrimary ? <StatusBadge label="Principal" tone="green" /> : null}
                    <StatusBadge label={contact.active ? 'Ativo' : 'Inativo'} tone={contact.active ? 'green' : 'gray'} />
                  </div>
                }
                meta={
                  <>
                    {contact.phone ?? '-'}
                    {contact.whatsapp ? ` | WhatsApp: ${contact.whatsapp}` : ''}
                    {contact.email ? ` | ${contact.email}` : ''}
                    {contact.notes ? ` | ${contact.notes}` : ''}
                  </>
                }
                actions={
                  canManage ? (
                    <RowActions
                      canManage={canManage}
                      onEdit={() => {
                        resetContactForm(contact);
                        setContactModalOpen(true);
                      }}
                      onDelete={() => setContactToDelete(contact)}
                    />
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <SectionTitle>Dados bancarios</SectionTitle>
          {canManage ? (
            <Button
              size="sm"
              onClick={() => {
                resetBankForm();
                setBankModalOpen(true);
              }}
            >
              <Plus size={14} style={{ marginRight: 6 }} />
              Nova conta
            </Button>
          ) : null}
        </div>

        {bankAccountsQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(bankAccountsQuery.error)} /> : null}
        {bankAccountsQuery.isLoading ? <Skeleton height={120} /> : null}
        {!bankAccountsQuery.isLoading && rows.banks.length === 0 ? (
          <EmptyState title="Sem contas bancarias" description="Nenhuma conta bancaria foi cadastrada para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {rows.banks.map((bankAccount) => (
              <CardRow
                key={bankAccount.id}
                title={bankAccount.bankName}
                subtitle={`Agencia: ${bankAccount.branch ?? '-'} | Conta: ${bankAccount.accountNumber}${bankAccount.accountDigit ? `-${bankAccount.accountDigit}` : ''}`}
                badges={
                  <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                    {bankAccount.isPrimary ? <StatusBadge label="Principal" tone="green" /> : null}
                    <StatusBadge label={bankAccount.active ? 'Ativa' : 'Inativa'} tone={bankAccount.active ? 'green' : 'gray'} />
                  </div>
                }
                meta={
                  <>
                    Tipo: {bankAccountTypeLabel[bankAccount.accountType]}
                    {bankAccount.pixKey ? ` | PIX: ${bankAccount.pixKey}` : ''}
                    {bankAccount.holderName ? ` | Titular: ${bankAccount.holderName}` : ''}
                    {bankAccount.holderTaxId ? ` | Documento: ${bankAccount.holderTaxId}` : ''}
                  </>
                }
                actions={
                  canManage ? (
                    <RowActions
                      canManage={canManage}
                      onEdit={() => {
                        resetBankForm(bankAccount);
                        setBankModalOpen(true);
                      }}
                      onDelete={() => setBankToDelete(bankAccount)}
                    />
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <SectionTitle>Documentos</SectionTitle>
          {canManage ? (
            <Button
              size="sm"
              onClick={() => {
                resetDocumentForm();
                setDocumentModalOpen(true);
              }}
            >
              <Plus size={14} style={{ marginRight: 6 }} />
              Novo documento
            </Button>
          ) : null}
        </div>

        {documentsQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(documentsQuery.error)} /> : null}
        {documentsQuery.isLoading ? <Skeleton height={120} /> : null}
        {!documentsQuery.isLoading && rows.documents.length === 0 ? (
          <EmptyState title="Sem documentos" description="Nenhum documento foi cadastrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {rows.documents.map((document) => (
              <CardRow
                key={document.id}
                title={documentTypeLabel[document.documentType]}
                subtitle={document.documentNumber ?? 'Sem numero cadastrado'}
                badges={<StatusBadge label={document.status} tone={documentStatusTone[document.status]} />}
                meta={
                  <>
                    Emitido: {document.issuedAt ? formatDate(document.issuedAt) : '-'}
                    {document.expiresAt ? ` | Validade: ${formatDate(document.expiresAt)}` : ''}
                    {document.attachment?.originalName ? ` | Anexo: ${document.attachment.originalName}` : ''}
                  </>
                }
                actions={
                  canManage ? (
                    <RowActions
                      canManage={canManage}
                      onEdit={() => {
                        resetDocumentForm(document);
                        setDocumentModalOpen(true);
                      }}
                      onDelete={() => setDocumentToDelete(document)}
                    />
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
          <SectionTitle>Vinculos operacionais</SectionTitle>
          {canManage ? (
            <Button
              size="sm"
              onClick={() => {
                resetLinkForm();
                setLinkModalOpen(true);
              }}
            >
              <Plus size={14} style={{ marginRight: 6 }} />
              Novo vinculo
            </Button>
          ) : null}
        </div>

        {linksQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(linksQuery.error)} /> : null}
        {linksQuery.isLoading ? <Skeleton height={120} /> : null}
        {!linksQuery.isLoading && rows.links.length === 0 ? (
          <EmptyState title="Sem vinculos" description="Nenhum vinculo operacional foi cadastrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {rows.links.map((link) => (
              <CardRow
                key={link.id}
                title={linkTypeLabel[link.linkType]}
                subtitle={link.referenceName ?? link.referenceCode ?? link.referenceId ?? 'Sem referencia'}
                badges={<StatusBadge label={link.active ? 'Ativo' : 'Inativo'} tone={link.active ? 'green' : 'gray'} />}
                meta={
                  <>
                    {link.referenceCode ? `Codigo: ${link.referenceCode}` : 'Codigo: -'}
                    {link.referenceId ? ` | ID: ${link.referenceId}` : ''}
                    {link.notes ? ` | ${link.notes}` : ''}
                  </>
                }
                actions={
                  canManage ? (
                    <RowActions
                      canManage={canManage}
                      onEdit={() => {
                        resetLinkForm(link);
                        setLinkModalOpen(true);
                      }}
                      onDelete={() => setLinkToDelete(link)}
                    />
                  ) : null
                }
              />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>Historico</SectionTitle>
        {historyQuery.isError ? <Alert variant="danger" message={getApiErrorMessage(historyQuery.error)} /> : null}
        {historyQuery.isLoading ? <Skeleton height={120} /> : null}
        {!historyQuery.isLoading && rows.history.length === 0 ? (
          <EmptyState title="Sem historico" description="Nenhum evento foi registrado para este fornecedor ainda." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {rows.history.map((entry: SupplierHistoryEntry) => (
              <div
                key={entry.id}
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
                  <strong style={{ fontSize: '0.875rem' }}>{entry.title}</strong>
                  <StatusBadge label={entry.actionType} tone="blue" />
                </div>
                {entry.description ? <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>{entry.description}</div> : null}
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {formatDateTime(entry.createdAt)}
                  {entry.actorId ? ` | ${entry.actorId}` : ''}
                </div>
                {entry.metadata ? (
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
                    {JSON.stringify(entry.metadata, null, 2)}
                  </pre>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle>Ativos vinculados</SectionTitle>
        {!supplier.assets?.length ? (
          <EmptyState title="Sem ativos vinculados" description="Ainda nao existem ativos associados a este fornecedor." />
        ) : (
          <div style={{ display: 'grid', gap: '0.75rem' }}>
            {supplier.assets.map((asset) => (
              <CardRow
                key={asset.id}
                title={asset.name}
                subtitle={asset.code}
                badges={<StatusBadge label={asset.status} tone={asset.active ? 'green' : 'gray'} />}
                meta={formatDateTime(asset.createdAt)}
              />
            ))}
          </div>
        )}
      </Card>

      <Modal open={showContractModal} title="Adicionar contrato" onClose={() => setShowContractModal(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <Input label="Numero do contrato *" value={contractForm.contractCode} onChange={(e) => setContractForm((f) => ({ ...f, contractCode: e.target.value }))} />
            <Input label="Titulo *" value={contractForm.title} onChange={(e) => setContractForm((f) => ({ ...f, title: e.target.value }))} />
            <Select
              label="Status"
              value={contractForm.status}
              onChange={(e) => setContractForm((f) => ({ ...f, status: e.target.value as SupplierContractStatus }))}
              options={[
                { value: 'DRAFT', label: 'Rascunho' },
                { value: 'ACTIVE', label: 'Ativo' },
                { value: 'SUSPENDED', label: 'Suspenso' },
                { value: 'EXPIRED', label: 'Expirado' },
                { value: 'CANCELED', label: 'Cancelado' }
              ]}
            />
          </div>
          <div className="inline-form">
            <Input type="datetime-local" label="Data de inicio *" value={contractForm.startDate} onChange={(e) => setContractForm((f) => ({ ...f, startDate: e.target.value }))} />
            <Input type="datetime-local" label="Data de termino" value={contractForm.endDate ?? ''} onChange={(e) => setContractForm((f) => ({ ...f, endDate: e.target.value }))} />
            <Input type="number" min="0" step="0.01" label="Valor mensal" value={contractForm.monthlyValue ?? ''} onChange={(e) => setContractForm((f) => ({ ...f, monthlyValue: e.target.value ? Number(e.target.value) : undefined }))} />
          </div>
          <Input
            type="number"
            min="1"
            max="180"
            label="Alerta renovacao (dias)"
            value={contractForm.renewalAlertDays}
            onChange={(e) => setContractForm((f) => ({ ...f, renewalAlertDays: Number(e.target.value) }))}
          />
          <div>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>Observacoes</label>
            <textarea
              rows={4}
              value={contractForm.notes ?? ''}
              onChange={(e) => setContractForm((f) => ({ ...f, notes: e.target.value }))}
              style={{ width: '100%', minHeight: 120, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}
            />
          </div>
          {createSupplierContract.isError ? <Alert variant="danger" message={getApiErrorMessage(createSupplierContract.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setShowContractModal(false)} disabled={createSupplierContract.isPending}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSubmitContract()} disabled={createSupplierContract.isPending || !contractForm.contractCode || !contractForm.title || !contractForm.startDate}>
              {createSupplierContract.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={contactModalOpen} title={editingContact ? 'Editar contato' : 'Novo contato'} onClose={() => setContactModalOpen(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <Input label="Nome *" value={contactForm.name} onChange={(e) => setContactForm((f) => ({ ...f, name: e.target.value }))} />
            <Input label="Tipo / cargo" value={contactForm.role ?? ''} onChange={(e) => setContactForm((f) => ({ ...f, role: e.target.value }))} />
            <Input label="Departamento" value={contactForm.department ?? ''} onChange={(e) => setContactForm((f) => ({ ...f, department: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Input label="E-mail" value={contactForm.email ?? ''} onChange={(e) => setContactForm((f) => ({ ...f, email: e.target.value }))} />
            <Input label="Telefone" value={contactForm.phone ?? ''} onChange={(e) => setContactForm((f) => ({ ...f, phone: e.target.value }))} />
            <Input label="WhatsApp" value={contactForm.whatsapp ?? ''} onChange={(e) => setContactForm((f) => ({ ...f, whatsapp: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Select
              label="Principal"
              value={contactForm.isPrimary ? 'true' : 'false'}
              onChange={(e) => setContactForm((f) => ({ ...f, isPrimary: e.target.value === 'true' }))}
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
            />
            <Select
              label="Status"
              value={contactForm.active ? 'true' : 'false'}
              onChange={(e) => setContactForm((f) => ({ ...f, active: e.target.value === 'true' }))}
              options={[
                { value: 'true', label: 'Ativo' },
                { value: 'false', label: 'Inativo' }
              ]}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>Observacoes</label>
            <textarea
              rows={4}
              value={contactForm.notes ?? ''}
              onChange={(e) => setContactForm((f) => ({ ...f, notes: e.target.value }))}
              style={{ width: '100%', minHeight: 120, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}
            />
          </div>
          {createContact.isError || updateContact.isError ? (
            <Alert variant="danger" message={getApiErrorMessage(createContact.error ?? updateContact.error)} />
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setContactModalOpen(false)} disabled={createContact.isPending || updateContact.isPending}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSubmitContact()} disabled={createContact.isPending || updateContact.isPending || !contactForm.name}>
              {createContact.isPending || updateContact.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={bankModalOpen} title={editingBank ? 'Editar conta bancaria' : 'Nova conta bancaria'} onClose={() => setBankModalOpen(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <Input label="Banco *" value={bankForm.bankName} onChange={(e) => setBankForm((f) => ({ ...f, bankName: e.target.value }))} />
            <Input label="Codigo do banco" value={bankForm.bankCode ?? ''} onChange={(e) => setBankForm((f) => ({ ...f, bankCode: e.target.value }))} />
            <Select
              label="Tipo de conta"
              value={bankForm.accountType}
              onChange={(e) => setBankForm((f) => ({ ...f, accountType: e.target.value as CreateSupplierBankAccountInput['accountType'] }))}
              options={[
                { value: 'CHECKING', label: 'Corrente' },
                { value: 'SAVINGS', label: 'Poupanca' },
                { value: 'PAYMENT', label: 'Pagamento' },
                { value: 'DIGITAL', label: 'Digital' },
                { value: 'OTHER', label: 'Outro' }
              ]}
            />
          </div>
          <div className="inline-form">
            <Input label="Agencia" value={bankForm.branch ?? ''} onChange={(e) => setBankForm((f) => ({ ...f, branch: e.target.value }))} />
            <Input label="Conta *" value={bankForm.accountNumber} onChange={(e) => setBankForm((f) => ({ ...f, accountNumber: e.target.value }))} />
            <Input label="Digito" value={bankForm.accountDigit ?? ''} onChange={(e) => setBankForm((f) => ({ ...f, accountDigit: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Input label="Titular *" value={bankForm.holderName} onChange={(e) => setBankForm((f) => ({ ...f, holderName: e.target.value }))} />
            <Input label="Documento do titular" value={bankForm.holderTaxId ?? ''} onChange={(e) => setBankForm((f) => ({ ...f, holderTaxId: e.target.value }))} />
            <Input label="Chave PIX" value={bankForm.pixKey ?? ''} onChange={(e) => setBankForm((f) => ({ ...f, pixKey: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Select
              label="Principal"
              value={bankForm.isPrimary ? 'true' : 'false'}
              onChange={(e) => setBankForm((f) => ({ ...f, isPrimary: e.target.value === 'true' }))}
              options={[
                { value: 'false', label: 'Nao' },
                { value: 'true', label: 'Sim' }
              ]}
            />
            <Select
              label="Status"
              value={bankForm.active ? 'true' : 'false'}
              onChange={(e) => setBankForm((f) => ({ ...f, active: e.target.value === 'true' }))}
              options={[
                { value: 'true', label: 'Ativa' },
                { value: 'false', label: 'Inativa' }
              ]}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>Observacoes</label>
            <textarea
              rows={4}
              value={bankForm.notes ?? ''}
              onChange={(e) => setBankForm((f) => ({ ...f, notes: e.target.value }))}
              style={{ width: '100%', minHeight: 120, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}
            />
          </div>
          {createBankAccount.isError || updateBankAccount.isError ? (
            <Alert variant="danger" message={getApiErrorMessage(createBankAccount.error ?? updateBankAccount.error)} />
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setBankModalOpen(false)} disabled={createBankAccount.isPending || updateBankAccount.isPending}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSubmitBank()} disabled={createBankAccount.isPending || updateBankAccount.isPending || !bankForm.bankName || !bankForm.accountNumber || !bankForm.holderName}>
              {createBankAccount.isPending || updateBankAccount.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={documentModalOpen} title={editingDocument ? 'Editar documento' : 'Novo documento'} onClose={() => setDocumentModalOpen(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <Select
              label="Tipo de documento *"
              value={documentForm.documentType}
              onChange={(e) => setDocumentForm((f) => ({ ...f, documentType: e.target.value as CreateSupplierDocumentInput['documentType'] }))}
              options={[
                { value: 'SOCIAL_CONTRACT', label: 'Contrato social' },
                { value: 'CNPJ_CARD', label: 'Cartao CNPJ' },
                { value: 'NEGATIVE_CERTIFICATE', label: 'Certidao negativa' },
                { value: 'BANK_PROOF', label: 'Comprovante bancario' },
                { value: 'ID_DOCUMENT', label: 'Documento de identidade' },
                { value: 'ADDRESS_PROOF', label: 'Comprovante de endereco' },
                { value: 'COMMERCIAL_PROPOSAL', label: 'Proposta comercial' },
                { value: 'CONTRACT', label: 'Contrato' },
                { value: 'INVOICE', label: 'Nota fiscal' },
                { value: 'LICENSE', label: 'Licenca' },
                { value: 'OTHER', label: 'Outro' }
              ]}
            />
            <Select
              label="Status"
              value={documentForm.status ?? 'PENDING'}
              onChange={(e) => setDocumentForm((f) => ({ ...f, status: e.target.value as CreateSupplierDocumentInput['status'] }))}
              options={[
                { value: 'PENDING', label: 'Pendente' },
                { value: 'VALID', label: 'Valido' },
                { value: 'EXPIRED', label: 'Vencido' },
                { value: 'REJECTED', label: 'Rejeitado' }
              ]}
            />
            <Input label="Numero" value={documentForm.documentNumber ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, documentNumber: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Input type="datetime-local" label="Data de emissao" value={documentForm.issuedAt ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, issuedAt: e.target.value }))} />
            <Input type="datetime-local" label="Data de validade" value={documentForm.expiresAt ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, expiresAt: e.target.value }))} />
            <Input label="Attachment ID" value={documentForm.attachmentId ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, attachmentId: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Input label="Uploaded by ID" value={documentForm.uploadedById ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, uploadedById: e.target.value }))} />
            <Input label="Verified by ID" value={documentForm.verifiedById ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, verifiedById: e.target.value }))} />
            <Input type="datetime-local" label="Data de verificacao" value={documentForm.verifiedAt ?? ''} onChange={(e) => setDocumentForm((f) => ({ ...f, verifiedAt: e.target.value }))} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>Observacoes</label>
            <textarea
              rows={4}
              value={documentForm.notes ?? ''}
              onChange={(e) => setDocumentForm((f) => ({ ...f, notes: e.target.value }))}
              style={{ width: '100%', minHeight: 120, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}
            />
          </div>
          {createDocument.isError || updateDocument.isError ? (
            <Alert variant="danger" message={getApiErrorMessage(createDocument.error ?? updateDocument.error)} />
          ) : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setDocumentModalOpen(false)} disabled={createDocument.isPending || updateDocument.isPending}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSubmitDocument()} disabled={createDocument.isPending || updateDocument.isPending || !documentForm.documentType}>
              {createDocument.isPending || updateDocument.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={linkModalOpen} title={editingLink ? 'Editar vinculo' : 'Novo vinculo'} onClose={() => setLinkModalOpen(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <div className="inline-form">
            <Select
              label="Tipo de vinculo *"
              value={linkForm.linkType}
              onChange={(e) => setLinkForm((f) => ({ ...f, linkType: e.target.value as CreateSupplierOperationalLinkInput['linkType'] }))}
              options={[
                { value: 'SERVICE_ORDER', label: 'Ordem de servico' },
                { value: 'ASSET', label: 'Ativo' },
                { value: 'MAINTENANCE', label: 'Manutencao' },
                { value: 'INVOICE', label: 'Fatura' },
                { value: 'PAYABLE_ACCOUNT', label: 'Conta a pagar' },
                { value: 'CONTRACT', label: 'Contrato' },
                { value: 'PURCHASE', label: 'Compra' },
                { value: 'COST_CENTER', label: 'Centro de custo' },
                { value: 'PROJECT', label: 'Projeto' },
                { value: 'INTERNAL_RESPONSIBLE', label: 'Responsavel interno' }
              ]}
            />
            <Input label="Entidade relacionada" value={linkForm.referenceName ?? ''} onChange={(e) => setLinkForm((f) => ({ ...f, referenceName: e.target.value }))} />
            <Input label="Codigo relacionado" value={linkForm.referenceCode ?? ''} onChange={(e) => setLinkForm((f) => ({ ...f, referenceCode: e.target.value }))} />
          </div>
          <div className="inline-form">
            <Input label="ID relacionado" value={linkForm.referenceId ?? ''} onChange={(e) => setLinkForm((f) => ({ ...f, referenceId: e.target.value }))} />
            <Select
              label="Status"
              value={linkForm.active ? 'true' : 'false'}
              onChange={(e) => setLinkForm((f) => ({ ...f, active: e.target.value === 'true' }))}
              options={[
                { value: 'true', label: 'Ativo' },
                { value: 'false', label: 'Inativo' }
              ]}
            />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '0.35rem', fontSize: '0.875rem', fontWeight: 500 }}>Observacoes</label>
            <textarea
              rows={4}
              value={linkForm.notes ?? ''}
              onChange={(e) => setLinkForm((f) => ({ ...f, notes: e.target.value }))}
              style={{ width: '100%', minHeight: 120, padding: '0.75rem', borderRadius: '0.5rem', border: '1px solid var(--border)' }}
            />
          </div>
          {createLink.isError || updateLink.isError ? <Alert variant="danger" message={getApiErrorMessage(createLink.error ?? updateLink.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setLinkModalOpen(false)} disabled={createLink.isPending || updateLink.isPending}>
              Cancelar
            </Button>
            <Button onClick={() => void handleSubmitLink()} disabled={createLink.isPending || updateLink.isPending || !linkForm.linkType}>
              {createLink.isPending || updateLink.isPending ? 'Salvando...' : 'Salvar'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={showDeleteSupplier} title="Excluir fornecedor" onClose={() => setShowDeleteSupplier(false)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)', lineHeight: 1.6 }}>
            Essa acao remove o fornecedor da operacao. Contratos e historico sao preservados por exclusao logica.
          </p>
          {deleteSupplier.isError ? <Alert variant="danger" message={getApiErrorMessage(deleteSupplier.error)} /> : null}
          <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => setShowDeleteSupplier(false)} disabled={deleteSupplier.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteSupplier()} disabled={deleteSupplier.isPending}>
              {deleteSupplier.isPending ? 'Excluindo...' : 'Excluir fornecedor'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(contactToDelete)} title="Excluir contato" onClose={() => setContactToDelete(null)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)' }}>
            Excluir o contato {contactToDelete?.name ?? ''}? Esta acao apenas desativa o registro.
          </p>
          {deleteContact.isError ? <Alert variant="danger" message={getApiErrorMessage(deleteContact.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setContactToDelete(null)} disabled={deleteContact.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteContact()} disabled={deleteContact.isPending || !contactToDelete}>
              {deleteContact.isPending ? 'Excluindo...' : 'Excluir contato'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(bankToDelete)} title="Excluir conta bancaria" onClose={() => setBankToDelete(null)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)' }}>
            Excluir a conta bancaria {bankToDelete?.bankName ?? ''}? Esta acao apenas desativa o registro.
          </p>
          {deleteBankAccount.isError ? <Alert variant="danger" message={getApiErrorMessage(deleteBankAccount.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setBankToDelete(null)} disabled={deleteBankAccount.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteBank()} disabled={deleteBankAccount.isPending || !bankToDelete}>
              {deleteBankAccount.isPending ? 'Excluindo...' : 'Excluir conta'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(documentToDelete)} title="Excluir documento" onClose={() => setDocumentToDelete(null)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)' }}>
            Excluir o documento {documentToDelete ? documentTypeLabel[documentToDelete.documentType] : ''}? O registro sera removido da visao, mas o historico fica preservado.
          </p>
          {deleteDocument.isError ? <Alert variant="danger" message={getApiErrorMessage(deleteDocument.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setDocumentToDelete(null)} disabled={deleteDocument.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteDocument()} disabled={deleteDocument.isPending || !documentToDelete}>
              {deleteDocument.isPending ? 'Excluindo...' : 'Excluir documento'}
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(linkToDelete)} title="Excluir vinculo" onClose={() => setLinkToDelete(null)}>
        <div style={{ display: 'grid', gap: '1rem' }}>
          <p style={{ margin: 0, color: 'var(--text-soft)' }}>
            Excluir o vinculo {linkToDelete ? linkTypeLabel[linkToDelete.linkType] : ''}? O registro sera desativado.
          </p>
          {deleteLink.isError ? <Alert variant="danger" message={getApiErrorMessage(deleteLink.error)} /> : null}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
            <Button variant="secondary" onClick={() => setLinkToDelete(null)} disabled={deleteLink.isPending}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={() => void handleDeleteLink()} disabled={deleteLink.isPending || !linkToDelete}>
              {deleteLink.isPending ? 'Excluindo...' : 'Excluir vinculo'}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
