import { useParams } from 'react-router-dom';
import { PageHeader, Breadcrumbs, Card, Modal, Button, Input, Textarea, Alert } from '@/shared/ui';
import { useState } from 'react';

interface Measurement {
  id: string;
  mesPreparo: string;
  status: string;
  valorTotal: number;
  valorAprovado: number | null;
  items: { id: string; quantity: number; totalPrice: number }[];
}

export function MeasurementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [measurement] = useState<Measurement | null>(null);
  const [showApproveDialog, setShowApproveDialog] = useState(false);
  const [approveValue, setApproveValue] = useState('');

  if (!measurement) {
    return (
      <div>
        <Breadcrumbs items={[{ label: 'Dashboard' }, { label: 'Medições' }]} />
        <Alert variant="danger" title="Erro">
          Medição não encontrada
        </Alert>
      </div>
    );
  }

  return (
    <div>
      <Breadcrumbs
        items={[{ label: 'Dashboard' }, { label: 'Medições' }, { label: 'Detalhe' }]}
      />

      <PageHeader title={`Medição - ${new Date(measurement.mesPreparo).toLocaleDateString('pt-BR')}`} />

      <Card>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
          <div>
            <h3 style={{ marginTop: 0 }}>Status</h3>
            <p>{measurement.status}</p>
          </div>
          <div>
            <h3 style={{ marginTop: 0 }}>Valores</h3>
            <p>
              Total: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(measurement.valorTotal)}
            </p>
            {measurement.valorAprovado && (
              <p>
                Aprovado: {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(measurement.valorAprovado)}
              </p>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <h3 style={{ marginTop: 0 }}>Items ({measurement.items.length})</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
              <th style={{ textAlign: 'left', padding: '0.5rem' }}>Quantity</th>
              <th style={{ textAlign: 'right', padding: '0.5rem' }}>Total</th>
            </tr>
          </thead>
          <tbody>
            {measurement.items.map((item) => (
              <tr key={item.id} style={{ borderBottom: '1px solid #e5e7eb' }}>
                <td style={{ padding: '0.5rem' }}>{item.quantity}</td>
                <td style={{ padding: '0.5rem', textAlign: 'right' }}>
                  {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.totalPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {measurement.status === 'ENVIADA' && (
        <Card>
          <Button variant="primary" onClick={() => setShowApproveDialog(true)}>
            Aprovar Medição
          </Button>
        </Card>
      )}

      <Modal
        isOpen={showApproveDialog}
        title="Aprovar Medição"
        onClose={() => setShowApproveDialog(false)}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Input
            placeholder="Valor aprovado"
            type="number"
            value={approveValue}
            onChange={(e) => setApproveValue(e.target.value)}
          />
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setShowApproveDialog(false)}>
              Cancelar
            </Button>
            <Button variant="primary">Aprovar</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
