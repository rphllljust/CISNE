import { useMemo } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { FileText, History, MapPin, Shield, SquareActivity, Users } from 'lucide-react';

import type { ClientAddress, ClientContract, ClientDetail, ClientServiceOrder } from '@/entities/client/types';
import { useClientById } from '@/features/clients/api/clients.api';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';
import { Alert, Breadcrumbs, Button, Card, EmptyState, PageHeader, Skeleton, StatusBadge } from '@/shared/ui';

import '../../pages.css';

const tabs = [
  { id: 'overview', label: 'Visão Geral', icon: SquareActivity },
  { id: 'contacts', label: 'Contatos', icon: Users },
  { id: 'addresses', label: 'Endereços', icon: MapPin },
  { id: 'contracts', label: 'Contratos', icon: FileText },
  { id: 'service-orders', label: 'Ordens de Serviço', icon: Shield },
  { id: 'documents', label: 'Documentos', icon: FileText },
  { id: 'finance', label: 'Financeiro', icon: FileText },
  { id: 'history', label: 'Histórico', icon: History },
  { id: 'audit', label: 'Auditoria', icon: Shield }
] as const;

function getPrimaryAddress(client: ClientDetail): ClientAddress | undefined {
  return client.addresses.find((address) => address.isPrimary) ?? client.addresses[0];
}

function getActiveContracts(client: ClientDetail): ClientContract[] {
  return client.contracts.filter((contract) => !contract.endDate || new Date(contract.endDate) > new Date());
}

function getActiveServiceOrders(client: ClientDetail): ClientServiceOrder[] {
  return client.serviceOrders.filter((order) => !['CANCELED'].includes(order.status));
}

function SectionTitle({ title, subtitle }: { title: string; subtitle?: string }): React.JSX.Element {
  return (
    <div style={{ display: 'grid', gap: 4, marginBottom: 12 }}>
      <h2 style={{ margin: 0, fontSize: '1rem' }}>{title}</h2>
      {subtitle ? <p style={{ margin: 0, color: 'var(--text-soft)', fontSize: '0.85rem' }}>{subtitle}</p> : null}
    </div>
  );
}

function AddressCard({ address }: { address: ClientAddress }): React.JSX.Element {
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: 14,
        background: 'var(--surface-soft)',
        display: 'grid',
        gap: 6
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {address.label ? <strong style={{ fontSize: '0.85rem' }}>{address.label}</strong> : null}
        {address.isPrimary ? <StatusBadge label="Principal" tone="blue" /> : null}
      </div>
      <div style={{ fontSize: '0.88rem' }}>
        {address.street}, {address.number}
        {address.complement ? ` - ${address.complement}` : ''}
      </div>
      <div style={{ fontSize: '0.82rem', color: 'var(--text-soft)' }}>
        {address.district} - {address.city}/{address.state} - {address.zipCode}
      </div>
    </div>
  );
}

function ContractCard({ contract }: { contract: ClientContract }): React.JSX.Element {
  const active = !contract.endDate || new Date(contract.endDate) > new Date();

  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: 14,
        background: 'var(--surface-soft)',
        display: 'grid',
        gap: 8
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <strong>{contract.title}</strong>
        <StatusBadge label={active ? 'Ativo' : 'Encerrado'} tone={active ? 'green' : 'gray'} />
      </div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>{contract.code}</div>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-soft)' }}>
        <span>Início: {formatDateTime(contract.startDate)}</span>
        {contract.endDate ? <span>Fim: {formatDateTime(contract.endDate)}</span> : null}
      </div>
      {contract.serviceScope ? <p style={{ margin: 0, fontSize: '0.82rem', lineHeight: 1.5 }}>{contract.serviceScope}</p> : null}
    </div>
  );
}

function ServiceOrderCard({ order }: { order: ClientServiceOrder }): React.JSX.Element {
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-md)',
        padding: 14,
        background: 'var(--surface-soft)',
        display: 'grid',
        gap: 8
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <strong>
          <Link to={`${appRoutes.serviceOrders}/${order.id}`} style={{ color: 'var(--primary)' }}>
            OS #{order.orderNumber}
          </Link>
        </strong>
        <StatusBadge label={order.status} tone={order.status === 'CANCELED' ? 'gray' : 'blue'} />
      </div>
      <div style={{ fontSize: '0.85rem' }}>{order.title}</div>
      <div style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>
        Atualizada em {formatDateTime(order.updatedAt)}
      </div>
    </div>
  );
}

export function ClientDetailPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const clientQuery = useClientById(id);
  const activeTab = searchParams.get('tab') ?? 'overview';

  const tabsToRender = useMemo(() => tabs, []);

  if (clientQuery.isLoading) {
    return (
      <section className="page-grid">
        <Skeleton height={72} />
        <div className="detail-grid">
          <Skeleton height={320} />
          <Skeleton height={220} />
        </div>
      </section>
    );
  }

  if (clientQuery.isError || !clientQuery.data) {
    return (
      <section className="page-grid">
        <PageHeader title="Cliente" subtitle="Nao foi possivel carregar os dados do cliente." />
        <Alert
          variant="danger"
          message="Nao foi possivel carregar os dados do cliente."
          action={
            <div style={{ display: 'flex', gap: 8 }}>
              <Button variant="secondary" onClick={() => void clientQuery.refetch()}>
                Tentar novamente
              </Button>
              <Button variant="secondary" onClick={() => void navigate(-1)}>
                Voltar
              </Button>
            </div>
          }
        />
      </section>
    );
  }

  const client = clientQuery.data;
  const primaryAddress = getPrimaryAddress(client);
  const activeContracts = getActiveContracts(client);
  const activeServiceOrders = getActiveServiceOrders(client);

  function renderTabContent(): React.ReactNode {
    switch (activeTab) {
      case 'contacts':
        return (
          <Card>
            <SectionTitle title="Contatos do cliente" subtitle="Dados principais para comunicação operacional e financeira." />
            <div className="detail-fields">
              <div className="detail-field">
                <span className="detail-field-label">Contato principal</span>
                <span className="detail-field-value">{client.contactName || '-'}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">E-mail</span>
                <span className="detail-field-value">{client.email || '-'}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Telefone</span>
                <span className="detail-field-value">{client.phone || client.mobile || '-'}</span>
              </div>
              <div className="detail-field">
                <span className="detail-field-label">Status</span>
                <span className="detail-field-value">
                  <StatusBadge label={client.active ? 'Ativo' : 'Inativo'} tone={client.active ? 'green' : 'gray'} />
                </span>
              </div>
            </div>
          </Card>
        );
      case 'addresses':
        return (
          <Card>
            <SectionTitle title="Endereços" subtitle="Cadastro de localizações vinculadas ao cliente." />
            {client.addresses.length === 0 ? (
              <EmptyState title="Sem endereços" description="Este cliente ainda não possui endereços cadastrados." />
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {client.addresses.map((address) => (
                  <AddressCard key={address.id} address={address} />
                ))}
              </div>
            )}
          </Card>
        );
      case 'contracts':
        return (
          <Card>
            <SectionTitle title="Contratos" subtitle="Histórico contratual e vínculos vigentes." />
            {client.contracts.length === 0 ? (
              <EmptyState title="Sem contratos" description="Não há contratos vinculados a este cliente." />
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {client.contracts.map((contract) => (
                  <ContractCard key={contract.id} contract={contract} />
                ))}
              </div>
            )}
          </Card>
        );
      case 'service-orders':
        return (
          <Card>
            <SectionTitle title="Ordens de serviço" subtitle="Ordens já vinculadas a este cliente." />
            {activeServiceOrders.length === 0 ? (
              <EmptyState
                title="Sem ordens vinculadas"
                description="Ainda não há OS registradas para este cliente."
                action={
                  <Link to={`${appRoutes.serviceOrderNew}?clientId=${id}`}>
                    <Button size="sm">Nova OS</Button>
                  </Link>
                }
              />
            ) : (
              <div style={{ display: 'grid', gap: 10 }}>
                {activeServiceOrders.map((order) => (
                  <ServiceOrderCard key={order.id} order={order} />
                ))}
              </div>
            )}
          </Card>
        );
      case 'documents':
      case 'finance':
      case 'history':
      case 'audit':
        return (
          <Card>
            <SectionTitle title={tabsToRender.find((tab) => tab.id === activeTab)?.label ?? 'Detalhes'} />
            <EmptyState
              title="Em evolução"
              description="Esta aba será conectada ao próximo módulo operacional. A estrutura já está pronta para receber dados reais."
            />
          </Card>
        );
      case 'overview':
      default:
        return (
          <div className="detail-grid">
            <Card title="Dados principais">
              <div className="detail-fields">
                <div className="detail-field">
                  <span className="detail-field-label">Tipo</span>
                  <span className="detail-field-value">{client.type === 'BUSINESS' ? 'Pessoa juridica' : 'Pessoa fisica'}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">CPF/CNPJ</span>
                  <span className="detail-field-value" style={{ fontFamily: 'var(--font-mono)' }}>
                    {client.taxId}
                  </span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Status</span>
                  <span className="detail-field-value">
                    <StatusBadge label={client.active ? 'Ativo' : 'Inativo'} tone={client.active ? 'green' : 'gray'} />
                  </span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Contato</span>
                  <span className="detail-field-value">{client.contactName || '-'}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">E-mail</span>
                  <span className="detail-field-value">{client.email || '-'}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Telefone</span>
                  <span className="detail-field-value">{client.phone || client.mobile || '-'}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Criado em</span>
                  <span className="detail-field-value">{formatDateTime(client.createdAt)}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Atualizado em</span>
                  <span className="detail-field-value">{formatDateTime(client.updatedAt)}</span>
                </div>
              </div>

              {client.notes ? (
                <>
                  <hr className="section-divider" />
                  <div className="detail-field">
                    <span className="detail-field-label">Observações</span>
                    <span className="detail-field-value" style={{ whiteSpace: 'pre-line', lineHeight: 1.6 }}>
                      {client.notes}
                    </span>
                  </div>
                </>
              ) : null}
            </Card>

            <Card title="Resumo operacional">
              <div className="detail-fields">
                <div className="detail-field">
                  <span className="detail-field-label">Endereço principal</span>
                  <span className="detail-field-value">
                    {primaryAddress ? `${primaryAddress.street}, ${primaryAddress.number}` : '-'}
                  </span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Cidade / UF</span>
                  <span className="detail-field-value">
                    {primaryAddress ? `${primaryAddress.city}/${primaryAddress.state}` : '-'}
                  </span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Contratos ativos</span>
                  <span className="detail-field-value">{activeContracts.length}</span>
                </div>
                <div className="detail-field">
                  <span className="detail-field-label">Ordens de serviço</span>
                  <span className="detail-field-value">{client.serviceOrders.length}</span>
                </div>
              </div>
            </Card>
          </div>
        );
    }
  }

  return (
    <section className="page-grid">
      <PageHeader
        eyebrow="CRM"
        breadcrumbs={
          <Breadcrumbs
            items={[
              { label: 'Painel', to: appRoutes.dashboard },
              { label: 'Clientes', to: appRoutes.clients },
              { label: client.name }
            ]}
          />
        }
        title={client.name}
        subtitle={client.legalName ?? (client.type === 'BUSINESS' ? 'Pessoa juridica' : 'Pessoa fisica')}
        actions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => void navigate(`${appRoutes.clientEdit.replace(':id', id)}`)}>
              Editar
            </Button>
            <Link to={`${appRoutes.serviceOrderNew}?clientId=${id}`}>
              <Button>Criar OS</Button>
            </Link>
            <Button variant="secondary" onClick={() => void navigate(appRoutes.clients)}>
              Voltar
            </Button>
          </div>
        }
      />

      <div className="tabs-bar">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              type="button"
              className={`tabs-pill ${selected ? 'tabs-pill-active' : ''}`}
              onClick={() => {
                const next = new URLSearchParams(searchParams);
                next.set('tab', tab.id);
                setSearchParams(next);
              }}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {renderTabContent()}
    </section>
  );
}
