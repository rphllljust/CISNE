import { useMemo, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Download, Plus, Upload, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

import type { ClientListItem } from '@/entities/client/types';
import { createClient, deleteClient, useClients, type ClientsFilter } from '@/features/clients/api/clients.api';
import { httpClient } from '@/shared/api/http-client';
import { appRoutes } from '@/shared/constants/routes';
import { formatDateTime } from '@/shared/lib/date';
import type { PaginatedResult } from '@/shared/types/pagination';
import {
  Alert,
  Breadcrumbs,
  Button,
  DataTable,
  EmptyState,
  FilterBar,
  Input,
  MetricCard,
  PageHeader,
  Pagination,
  Select,
  StatusBadge
} from '@/shared/ui';
import { useToastStore } from '@/shared/ui/toast';

import '../../pages.css';

const clientTypeOptions = [
  { value: '', label: 'Todos os tipos' },
  { value: 'BUSINESS', label: 'Pessoa juridica' },
  { value: 'INDIVIDUAL', label: 'Pessoa fisica' }
];

const statusOptions = [
  { value: '', label: 'Todos os status' },
  { value: 'true', label: 'Ativo' },
  { value: 'false', label: 'Inativo' }
];

const contractOptions = [
  { value: '', label: 'Todos' },
  { value: 'true', label: 'Com contrato ativo' },
  { value: 'false', label: 'Sem contrato ativo' }
];

const sortOptions = [
  { value: 'updatedAt:desc', label: 'Mais recentes' },
  { value: 'updatedAt:asc', label: 'Mais antigos' },
  { value: 'name:asc', label: 'Nome A-Z' },
  { value: 'name:desc', label: 'Nome Z-A' },
  { value: 'taxId:asc', label: 'CPF/CNPJ' }
];

function getPrimaryAddress(client: ClientListItem) {
  return client.addresses.find((address) => address.isPrimary) ?? client.addresses[0];
}

function hasActiveContract(client: ClientListItem): boolean {
  return client.contracts.some((contract) => contract.status === 'ACTIVE');
}

function escapeCsv(value: unknown): string {
  const text =
    value == null
      ? ''
      : typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
        ? String(value)
        : '';
  if (/[",\n\r;]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];

    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (char === ',' && !inQuotes) {
      cells.push(current);
      current = '';
      continue;
    }

    current += char;
  }

  cells.push(current);
  return cells;
}

function parseCsvRows(text: string): Array<Record<string, string>> {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return [];
  }

  const headers = splitCsvLine(lines[0]!).map((header) => header.trim().toUpperCase());

  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    return headers.reduce<Record<string, string>>((record, header, index) => {
      record[header] = (values[index] ?? '').trim();
      return record;
    }, {});
  });
}

async function exportClientsCsv(filter: ClientsFilter): Promise<void> {
  const pageSize = 100;
  const firstPage = await httpClient.get<PaginatedResult<ClientListItem>>('/clients', {
    params: { ...filter, page: 1, limit: pageSize }
  });
  const firstPageData = firstPage.data;
  const allClients = [...(firstPageData.items ?? firstPageData.data ?? [])];
  const totalPages = firstPageData.meta?.totalPages ?? Math.max(1, Math.ceil((firstPageData.total ?? allClients.length) / pageSize));

  for (let page = 2; page <= totalPages; page += 1) {
    const { data } = await httpClient.get<PaginatedResult<ClientListItem>>('/clients', {
      params: { ...filter, page, limit: pageSize }
    });
    allClients.push(...(data.items ?? data.data ?? []));
  }

  const headers = [
    'Tipo',
    'Nome',
    'Razao Social',
    'CPF/CNPJ',
    'Contato',
    'Telefone',
    'Email',
    'Status',
    'Cidade',
    'Estado',
    'Endereco',
    'Contratos Ativos',
    'Atualizado Em'
  ];

  const rows = allClients.map((client) => {
    const primaryAddress = getPrimaryAddress(client);
    return [
      client.type,
      client.name,
      client.legalName ?? '',
      client.taxId,
      client.contactName ?? '',
      client.phone ?? client.mobile ?? '',
      client.email ?? '',
      client.active ? 'ATIVO' : 'INATIVO',
      primaryAddress?.city ?? '',
      primaryAddress?.state ?? '',
      primaryAddress ? `${primaryAddress.street}, ${primaryAddress.number}` : '',
      hasActiveContract(client) ? 'SIM' : 'NAO',
      formatDateTime(client.updatedAt)
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `clientes-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function importClientsCsv(file: File): Promise<{ created: number; failed: number }> {
  const text = await file.text();
  const records = parseCsvRows(text);
  let created = 0;
  let failed = 0;

  for (const record of records) {
    try {
      const taxId = record.CNPJ || record.CPF;
      if (!taxId) {
        failed += 1;
        continue;
      }

      await createClient({
        type: record.CNPJ ? 'BUSINESS' : 'INDIVIDUAL',
        name: record.RAZAO_SOCIAL || record.NOME || taxId,
        legalName: record.RAZAO_SOCIAL || undefined,
        taxId,
        email: record.EMAIL || undefined,
        phone: record.TELEFONE || undefined,
        mobile: record.WHATSAPP || undefined,
        contactName: record.NOME || undefined,
        notes: record.OBSERVACOES || undefined,
        active: (record.STATUS || '').toUpperCase() === 'ATIVO',
        addresses: [
          {
            label: 'Principal',
            street: record.RUA || '',
            number: record.NUMERO || '',
            district: record.BAIRRO || '',
            city: record.CIDADE || '',
            state: record.ESTADO || 'SP',
            zipCode: record.CEP || '',
            country: 'Brasil',
            isPrimary: true
          }
        ]
      });
      created += 1;
    } catch {
      failed += 1;
    }
  }

  return { created, failed };
}

export function ClientsListPage(): React.JSX.Element {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((state) => state.push);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [search, setSearch] = useState('');
  const [taxId, setTaxId] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [active, setActive] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [type, setType] = useState('');
  const [contractActive, setContractActive] = useState('');
  const [sort, setSort] = useState('updatedAt:desc');
  const [page, setPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const filter = useMemo<ClientsFilter>(
    () => ({
      page,
      limit: 20,
      search: search || undefined,
      taxId: taxId || undefined,
      contactName: contactName || undefined,
      email: email || undefined,
      active: active === '' ? undefined : active === 'true',
      city: city || undefined,
      state: state || undefined,
      type: type === '' ? undefined : (type as 'INDIVIDUAL' | 'BUSINESS'),
      contractActive: contractActive === '' ? undefined : contractActive === 'true',
      sort
    }),
    [active, city, contactName, contractActive, email, page, search, sort, state, taxId, type]
  );

  const clientsQuery = useClients(filter);
  const rows = clientsQuery.data?.items ?? [];
  const meta = clientsQuery.data?.meta;
  const summary = meta?.summary;

  const inactivateMutation = useMutation({
    mutationFn: async (id: string) => deleteClient(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['clients'] });
      pushToast({ type: 'success', message: 'Cliente inativado com sucesso.' });
    },
    onError: () => {
      pushToast({ type: 'error', message: 'Nao foi possivel inativar o cliente.' });
    }
  });

  function handleClear(): void {
    setSearch('');
    setTaxId('');
    setContactName('');
    setEmail('');
    setActive('');
    setCity('');
    setState('');
    setType('');
    setContractActive('');
    setSort('updatedAt:desc');
    setPage(1);
  }

  async function handleExport(): Promise<void> {
    setIsExporting(true);
    try {
      await exportClientsCsv(filter);
      pushToast({ type: 'success', message: 'Exportacao concluida.' });
    } catch {
      pushToast({ type: 'error', message: 'Nao foi possivel exportar os clientes.' });
    } finally {
      setIsExporting(false);
    }
  }

  async function handleImport(event: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    setIsImporting(true);
    try {
      const result = await importClientsCsv(file);
      await queryClient.invalidateQueries({ queryKey: ['clients'] });
      pushToast({
        type: 'success',
        message: `Importacao concluida: ${result.created} criados, ${result.failed} com erro.`
      });
    } catch {
      pushToast({ type: 'error', message: 'Falha ao importar o arquivo CSV.' });
    } finally {
      setIsImporting(false);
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
              { label: 'Clientes' }
            ]}
          />
        }
        title="Clientes"
        subtitle="Central de relacionamento com filtros operacionais, exportacao e historico de contratos."
        actions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={() => void handleExport()} disabled={isExporting || clientsQuery.isLoading}>
              <Download size={16} />
              {isExporting ? 'Exportando...' : 'Exportar'}
            </Button>
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()} disabled={isImporting}>
              <Upload size={16} />
              {isImporting ? 'Importando...' : 'Importar'}
            </Button>
            <Button onClick={() => void navigate(appRoutes.clientNew)}>
              <Plus size={16} />
              Novo Cliente
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              style={{ display: 'none' }}
              onChange={(event) => void handleImport(event)}
            />
          </div>
        }
      />

      <div className="metrics-grid">
        <MetricCard label="Total de clientes" value={summary?.total ?? meta?.total ?? 0} icon={Users} />
        <MetricCard label="Clientes ativos" value={summary?.active ?? 0} variant="success" />
        <MetricCard label="Clientes inativos" value={summary?.inactive ?? 0} variant="danger" />
        <MetricCard label="Com pendencia" value={summary?.pending ?? 0} variant="warning" />
      </div>

      <FilterBar
        actions={
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <Button variant="secondary" onClick={handleClear}>
              Limpar filtros
            </Button>
            <Button onClick={() => setPage(1)}>Aplicar filtros</Button>
          </div>
        }
      >
        <Input label="Buscar por nome" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Razao social ou nome fantasia" />
        <Input label="Buscar por CPF/CNPJ" value={taxId} onChange={(event) => setTaxId(event.target.value)} placeholder="Somente numeros ou formatado" />
        <Input label="Buscar por contato" value={contactName} onChange={(event) => setContactName(event.target.value)} placeholder="Nome do contato" />
        <Input label="Buscar por e-mail" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="contato@cliente.com.br" />
        <Select label="Status" value={active} onChange={(event) => setActive(event.target.value)} options={statusOptions} />
        <Input label="Cidade" value={city} onChange={(event) => setCity(event.target.value)} placeholder="Sao Paulo" />
        <Input label="UF" value={state} onChange={(event) => setState(event.target.value.toUpperCase())} placeholder="SP" maxLength={2} />
        <Select label="Tipo de cliente" value={type} onChange={(event) => setType(event.target.value)} options={clientTypeOptions} />
        <Select
          label="Contrato ativo"
          value={contractActive}
          onChange={(event) => setContractActive(event.target.value)}
          options={contractOptions}
        />
        <Select label="Ordenacao" value={sort} onChange={(event) => setSort(event.target.value)} options={sortOptions} />
      </FilterBar>

      {clientsQuery.isError ? (
        <Alert
          variant="danger"
          title="Nao foi possivel carregar os clientes"
          message="Verifique a conexao com a API e tente novamente."
          action={
            <Button variant="secondary" size="sm" onClick={() => void clientsQuery.refetch()}>
              Tentar novamente
            </Button>
          }
        />
      ) : null}

      <DataTable<ClientListItem>
        rows={rows}
        rowKey={(row) => row.id}
        loading={clientsQuery.isLoading}
        emptyMessage="Nenhum cliente encontrado para os filtros atuais."
        columns={[
          {
            key: 'name',
            title: 'Nome / Razao Social',
            render: (row) => (
              <div style={{ display: 'grid', gap: 2 }}>
                <Link to={`${appRoutes.clients}/${row.id}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                  {row.name}
                </Link>
                {row.legalName ? <span style={{ fontSize: '0.78rem', color: 'var(--text-soft)' }}>{row.legalName}</span> : null}
              </div>
            )
          },
          {
            key: 'taxId',
            title: 'CPF/CNPJ',
            width: '150px',
            render: (row) => <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{row.taxId}</span>
          },
          {
            key: 'contact',
            title: 'Contato principal',
            render: (row) => row.contactName || '-'
          },
          {
            key: 'phone',
            title: 'Telefone',
            width: '150px',
            render: (row) => row.phone || row.mobile || '-'
          },
          {
            key: 'email',
            title: 'E-mail',
            render: (row) =>
              row.email ? (
                <a href={`mailto:${row.email}`} style={{ color: 'var(--primary)' }}>
                  {row.email}
                </a>
              ) : (
                '-'
              )
          },
          {
            key: 'city',
            title: 'Cidade / UF',
            width: '130px',
            render: (row) => {
              const address = getPrimaryAddress(row);
              return address ? `${address.city}/${address.state}` : '-';
            }
          },
          {
            key: 'status',
            title: 'Status',
            width: '110px',
            render: (row) => <StatusBadge label={row.active ? 'Ativo' : 'Inativo'} tone={row.active ? 'green' : 'gray'} />
          },
          {
            key: 'updatedAt',
            title: 'Atualizado em',
            width: '160px',
            render: (row) => <span style={{ color: 'var(--text-soft)', fontSize: '0.8rem' }}>{formatDateTime(row.updatedAt)}</span>
          },
          {
            key: 'actions',
            title: 'Acoes',
            width: '260px',
            align: 'right',
            render: (row) => (
              <div className="table-actions" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <Link to={`${appRoutes.clients}/${row.id}`}>
                  <Button size="sm" variant="secondary">
                    Ver detalhes
                  </Button>
                </Link>
                <Link to={appRoutes.clientEdit.replace(':id', row.id)}>
                  <Button size="sm" variant="secondary">
                    Editar
                  </Button>
                </Link>
                <Link to={`${appRoutes.serviceOrderNew}?clientId=${row.id}`}>
                  <Button size="sm">Criar OS</Button>
                </Link>
                <Link to={`${appRoutes.clients}/${row.id}?tab=contracts`}>
                  <Button size="sm" variant="secondary">
                    Contratos
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={inactivateMutation.isPending}
                  onClick={() => {
                    if (window.confirm(`Inativar o cliente ${row.name}?`)) {
                      inactivateMutation.mutate(row.id);
                    }
                  }}
                >
                  Inativar
                </Button>
              </div>
            )
          }
        ]}
      />

      {rows.length === 0 && !clientsQuery.isLoading ? (
        <EmptyState
          title="Nenhum cliente encontrado"
          description="Ajuste os filtros ou importe a base de clientes para comecar."
          action={
            <Button onClick={() => void navigate(appRoutes.clientNew)}>
              <Plus size={16} />
              Novo Cliente
            </Button>
          }
        />
      ) : null}

      <Pagination meta={meta} loading={clientsQuery.isLoading} onPageChange={setPage} />
    </section>
  );
}
