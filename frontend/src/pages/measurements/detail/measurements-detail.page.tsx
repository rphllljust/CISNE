import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Edit2,
  FileText,
  MoreVertical,
} from 'lucide-react';
import {
  PageHeader,
  Breadcrumbs,
  Button,
  Card,
  StatusBadge,
  Alert,
  Skeleton,
  Dialog,
  Textarea,
  Input,
  Select,
} from '@/shared/ui';
import { apiClient } from '@/shared/lib/api-client';
import { getApiErrorMessage } from '@/shared/lib/api-error';
import '../measurements.css';

interface MeasurementDetail {
  id: string;
  contractId: string;
  mesPreparo: string;
  dataInicio: string;
  dataFim: string;
  status: 'EM_PREPARACAO' | 'ENVIADA' | 'APROVADA' | 'APROVADA_PARCIALMENTE' | 'REJEITADA';
  valorTotal: number;
  valorAprovado: number | null;
  dataEnvio: string | null;
  dataAprovacao: string | null;
  dataRejeicao: string | null;
  motivoRejeicao: string | null;
  items: {
    id: string;
    serviceOrderNum: number;
    quantity: number;
    unit: string;
    pricePerUnit: number;
    totalPrice: number;
  }[];
}

const statusConfig = {
  EM_PREPARACAO: { label: 'Em Preparação', color: 'gray' as const },
  ENVIADA: { label: 'Enviada', color: 'blue' as const },
  APROVADA: { label: 'Aprovada', color: 'green' as const },
  APROVADA_PARCIALMENTE: { label: 'Aprovada Parcialmente', color: 'orange' as const },
  REJEITADA: { label: 'Rejeitada', color: 'red' as const },
};

export function MeasurementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [measurement, setMeasurement] = useState<MeasurementDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [showApprovePartialDialog, setShowApprovePartialDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [approveValue, setApproveValue] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [partialValue, setPartialValue] = useState('');

  useEffect(() => {
    if (id) {
      loadMeasurement();
    }
  }, [id]);

  const loadMeasurement = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get(`/measurements/${id}`);
      setMeasurement(response.data);
      setApproveValue(response.data.valorTotal.toString());
      setPartialValue(response.data.valorTotal.toString());
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    try {
      const value = approveValue ? parseFloat(approveValue) : measurement?.valorTotal;
      await apiClient.post(`/measurements/${id}/approve`, {
        valorAprovado: value,
      });
      await loadMeasurement();
      setShowApproveDialog(false);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleApprovePartial = async () => {
    try {
      await apiClient.post(`/measurements/${id}/approve-partial`, {
        valorAprovado: parseFloat(partialValue),
        motivoRejeicao: rejectReason,
      });
      await loadMeasurement();
      setShowApprovePartialDialog(false);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const handleReject = async () => {
    try {
      await apiClient.post(`/measurements/${id}/reject`, {
        motivoRejeicao: rejectReason,
      });
      await loadMeasurement();
      setShowRejectDialog(false);
    } catch (err) {
      setError(getApiErrorMessage(err));
    }
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
    }).format(value);
  };

  const formatDate = (date: string | null) => {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('pt-BR');
  };

  if (loading) {
    return (
      <div className="measurement-detail-page">
        <Skeleton count={10} height={40} />
      </div>
    );
  }

  if (!measurement) {
    return (
      <div className="measurement-detail-page">
        <Alert variant="error">Medição não encontrada</Alert>
      </div>
    );
  }

  const canApprove = measurement.status === 'ENVIADA';

  return (
    <div className="measurement-detail-page">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', href: '/' },
          { label: 'Medições', href: '/measurements' },
          { label: `${formatDate(measurement.mesPreparo)}`, current: true },
        ]}
      />

      <div className="header-with-nav">
        <button onClick={() => navigate('/measurements')} className="back-button">
          <ArrowLeft size={20} />
        </button>
        <PageHeader
          title={`Medição - ${formatDate(measurement.mesPreparo)}`}
          description={`Contrato: ${measurement.contractId}`}
        />
      </div>

      {error && <Alert variant="error">{error}</Alert>}

      <div className="detail-grid">
        <Card className="status-card">
          <div className="status-info">
            <div className="status-badge">
              <StatusBadge
                status={statusConfig[measurement.status].label}
                variant={statusConfig[measurement.status].color}
              />
            </div>
            <div className="status-details">
              <p className="label">Status</p>
              <p className="value">{statusConfig[measurement.status].label}</p>
              {measurement.dataAprovacao && (
                <>
                  <p className="label mt-4">Aprovada em</p>
                  <p className="value">{formatDate(measurement.dataAprovacao)}</p>
                </>
              )}
            </div>
          </div>
        </Card>

        <Card className="values-card">
          <div className="value-row">
            <span className="label">Valor Total</span>
            <span className="value">{formatCurrency(measurement.valorTotal)}</span>
          </div>
          {measurement.valorAprovado && (
            <>
              <div className="value-row">
                <span className="label">Valor Aprovado</span>
                <span className="value approved">
                  {formatCurrency(measurement.valorAprovado)}
                </span>
              </div>
              <div className="value-row">
                <span className="label">Diferença (Glosa)</span>
                <span className="value gloss">
                  {formatCurrency(
                    measurement.valorTotal - (measurement.valorAprovado || 0)
                  )}
                </span>
              </div>
            </>
          )}
        </Card>
      </div>

      <Card className="items-card">
        <h3 className="card-title">Items da Medição ({measurement.items.length})</h3>
        <div className="items-table">
          <table>
            <thead>
              <tr>
                <th>OS #</th>
                <th>Quantidade</th>
                <th>Unidade</th>
                <th className="text-right">Preço Unit.</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {measurement.items.map((item) => (
                <tr key={item.id}>
                  <td className="font-mono">{item.serviceOrderNum}</td>
                  <td>{item.quantity}</td>
                  <td>{item.unit}</td>
                  <td className="text-right font-mono">
                    {formatCurrency(item.pricePerUnit)}
                  </td>
                  <td className="text-right font-mono">
                    {formatCurrency(item.totalPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {canApprove && (
        <Card className="actions-card">
          <h3 className="card-title">Ações</h3>
          <div className="action-buttons">
            <Button
              onClick={() => setShowApproveDialog(true)}
              variant="primary"
              icon={CheckCircle2}
            >
              Aprovar Medição
            </Button>
            <Button
              onClick={() => setShowApprovePartialDialog(true)}
              variant="secondary"
            >
              Aprovar Parcialmente (com Glosa)
            </Button>
            <Button
              onClick={() => setShowRejectDialog(true)}
              variant="danger"
              icon={XCircle}
            >
              Rejeitar
            </Button>
          </div>
        </Card>
      )}

      {/* Dialogs */}
      <Dialog
        isOpen={showApproveDialog}
        title="Aprovar Medição"
        onClose={() => setShowApproveDialog(false)}
      >
        <div className="dialog-content">
          <Input
            label="Valor Aprovado"
            type="number"
            value={approveValue}
            onChange={(e) => setApproveValue(e.target.value)}
            placeholder={formatCurrency(measurement.valorTotal)}
          />
          <div className="dialog-actions">
            <Button
              variant="secondary"
              onClick={() => setShowApproveDialog(false)}
            >
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleApprove}>
              Aprovar
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={showApprovePartialDialog}
        title="Aprovar Parcialmente"
        onClose={() => setShowApprovePartialDialog(false)}
      >
        <div className="dialog-content">
          <Input
            label="Valor Aprovado"
            type="number"
            value={partialValue}
            onChange={(e) => setPartialValue(e.target.value)}
            placeholder={formatCurrency(measurement.valorTotal)}
          />
          <Textarea
            label="Motivo da Glosa"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Descreva o motivo da rejeição parcial..."
          />
          <div className="dialog-actions">
            <Button
              variant="secondary"
              onClick={() => setShowApprovePartialDialog(false)}
            >
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleApprovePartial}>
              Aprovar
            </Button>
          </div>
        </div>
      </Dialog>

      <Dialog
        isOpen={showRejectDialog}
        title="Rejeitar Medição"
        onClose={() => setShowRejectDialog(false)}
      >
        <div className="dialog-content">
          <Textarea
            label="Motivo da Rejeição"
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Descreva o motivo da rejeição..."
          />
          <div className="dialog-actions">
            <Button
              variant="secondary"
              onClick={() => setShowRejectDialog(false)}
            >
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleReject}>
              Rejeitar
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
