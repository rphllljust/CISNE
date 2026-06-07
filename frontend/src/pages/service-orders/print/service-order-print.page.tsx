import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { serviceOrderStatusLabel, serviceOrderStatusTone } from '@/entities/service-order/status-map';
import { useServiceOrderById } from '@/features/service-orders/api/service-orders.api';
import { appRoutes } from '@/shared/constants/routes';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import { formatDateTime } from '@/shared/lib/date';
import { formatDynamicFieldValue } from '@/shared/lib/dynamic-field-value';
import { Alert, Breadcrumbs, Button, Skeleton, StatusBadge } from '@/shared/ui';

import { getFieldsForSector, resolveSectorFromCategoryName, serviceOrderSectorNames } from '../service-order-taxonomy';
import './service-order-print.page.css';

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function formatCurrency(value?: string | number | null): string {
  if (value === null || value === undefined || value === '') return '-';
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isNaN(parsed) ? '-' : currency.format(parsed);
}

export function ServiceOrderPrintPage(): React.JSX.Element {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const serviceOrderQuery = useServiceOrderById(id);

  const order = serviceOrderQuery.data;
  const sector = resolveSectorFromCategoryName(order?.serviceType?.categoryName);
  const conditionalFields = useMemo(() => getFieldsForSector(sector), [sector]);

  if (serviceOrderQuery.isLoading) {
    return (
      <div className="service-order-print-page">
        <Skeleton height={40} />
        <Skeleton height={800} />
      </div>
    );
  }

  if (serviceOrderQuery.isError || !order) {
    return (
      <div className="service-order-print-page">
        <div className="print-toolbar">
          <Button variant="secondary" onClick={() => void navigate(appRoutes.serviceOrders)}>
            Voltar
          </Button>
        </div>
        <Alert variant="danger" message={getApiErrorMessage(serviceOrderQuery.error)} />
      </div>
    );
  }

  const dynamicMap = new Map(order.dynamicFields.map((item) => [item.fieldKey, item.value]));

  return (
    <div className="service-order-print-page">
      <div className="print-toolbar no-print">
        <Breadcrumbs
          items={[
            { label: 'Painel', to: appRoutes.dashboard },
            { label: 'Ordens de Servico', to: appRoutes.serviceOrders },
            { label: `OS #${order.orderNumber}`, to: `${appRoutes.serviceOrders}/${id}` },
            { label: 'Impressao' }
          ]}
        />
        <div className="print-actions">
          <Button variant="secondary" onClick={() => void navigate(`${appRoutes.serviceOrders}/${id}`)}>
            Voltar
          </Button>
          <Button
            onClick={() => {
              window.print();
            }}
          >
            Imprimir / PDF
          </Button>
        </div>
      </div>

      <article className="print-sheet">
        <header className="print-header">
          <div>
            <p className="print-company">Cisne Rondônia Comércio e Serviços LTDA</p>
            <p className="print-company-sub">CNPJ: 11.897.171/0001-81</p>
          </div>
          <div className="print-status">
            <StatusBadge label={serviceOrderStatusLabel[order.status]} tone={serviceOrderStatusTone[order.status]} />
            <div className="print-order-code">OS #{order.orderNumber}</div>
          </div>
        </header>

        <section className="print-section">
          <h2>Dados do cliente</h2>
          <div className="print-grid">
            <div><span>Nome</span><strong>{order.client?.name ?? '-'}</strong></div>
            <div><span>CPF/CNPJ</span><strong>{order.client?.taxId ?? '-'}</strong></div>
            <div><span>Contato</span><strong>{order.client?.contactName ?? '-'}</strong></div>
            <div><span>E-mail</span><strong>{order.client?.email ?? '-'}</strong></div>
          </div>
        </section>

        <section className="print-section">
          <h2>Dados da OS</h2>
          <div className="print-grid">
            <div><span>Setor</span><strong>{serviceOrderSectorNames[sector]}</strong></div>
            <div><span>Tipo de serviço</span><strong>{order.serviceType?.name ?? '-'}</strong></div>
            <div><span>Aberta em</span><strong>{formatDateTime(order.openedAt)}</strong></div>
            <div><span>Prioridade</span><strong>{order.priority}</strong></div>
            <div><span>Responsável</span><strong>{order.assignedTechnician?.fullName ?? order.assignedTeam?.name ?? '-'}</strong></div>
            <div>
                <span>Local</span>
                <strong>
                  {order.locationAddress
                    ? `${order.locationAddress.street}, ${order.locationAddress.number} - ${order.locationAddress.city}/${order.locationAddress.state}`
                    : formatDynamicFieldValue(dynamicMap.get('operationLocation'))}
                </strong>
              </div>
          </div>
        </section>

        <section className="print-section">
          <h2>Descrição e observações</h2>
          <p className="print-paragraph">{order.description}</p>
          {order.internalNotes ? <p className="print-note"><strong>Interno:</strong> {order.internalNotes}</p> : null}
          {order.customerNotes ? <p className="print-note"><strong>Cliente:</strong> {order.customerNotes}</p> : null}
        </section>

        <section className="print-section">
          <h2>Campos condicionais</h2>
          <div className="print-grid">
            {conditionalFields.map((field) => (
                <div key={field.key}>
                  <span>{field.label}</span>
                  <strong>{formatDynamicFieldValue(dynamicMap.get(field.key))}</strong>
                </div>
              ))}
          </div>
        </section>

        <section className="print-section">
          <h2>Financeiro</h2>
          <div className="print-grid">
            <div><span>Valor estimado</span><strong>{formatCurrency(order.estimatedValue)}</strong></div>
            <div><span>Valor executado</span><strong>{formatCurrency(order.costValue)}</strong></div>
            <div><span>Status financeiro</span><strong>{order.costValue ? 'Faturado/Executado' : 'Não faturado'}</strong></div>
            <div><span>Prazo</span><strong>{formatDateTime(order.scheduledEndAt ?? order.slaDueAt)}</strong></div>
          </div>
        </section>

        <section className="print-section">
          <h2>Assinaturas</h2>
          <div className="signature-grid">
            <div className="signature-box">
              <span>Assinatura da empresa</span>
            </div>
            <div className="signature-box">
              <span>Assinatura do cliente</span>
            </div>
          </div>
        </section>

        <footer className="print-footer">
          Emitido em {formatDateTime(new Date())}
        </footer>
      </article>
    </div>
  );
}
