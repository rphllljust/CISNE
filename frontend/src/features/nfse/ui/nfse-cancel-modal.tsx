import { useState } from 'react';
import { X } from 'lucide-react';

import { Alert, Button, Modal } from '@/shared/ui';

interface NfseCancelModalProps {
  open: boolean;
  nfseNumero: number | null | undefined;
  onClose: () => void;
  onConfirm: (motivo: string) => Promise<void>;
  isLoading?: boolean;
}

export function NfseCancelModal({
  open,
  nfseNumero,
  onClose,
  onConfirm,
  isLoading = false
}: NfseCancelModalProps): React.JSX.Element | null {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');

  const handleConfirm = async (): Promise<void> => {
    if (motivo.length < 10) {
      setError('Motivo deve ter no minimo 10 caracteres');
      return;
    }

    try {
      await onConfirm(motivo);
      setMotivo('');
      setError('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cancelar');
    }
  };

  return (
    <Modal open={open} title={`Cancelar Nota Fiscal #${nfseNumero ?? '-'}`} onClose={onClose}>
      <div style={{ display: 'grid', gap: '1rem' }}>
        <Alert
          variant="danger"
          title="Atencao"
          message="Esta acao e irreversivel. Ao cancelar esta nota fiscal, ela sera cancelada junto a SEFAZ."
        />

        <div className="space-y-4 py-2">
          <div>
            <label className="block text-sm font-medium mb-2">Motivo do cancelamento *</label>
            <textarea
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                setError('');
              }}
              placeholder="Descreva o motivo do cancelamento (minimo 10 caracteres)"
              minLength={10}
              maxLength={500}
              rows={4}
              className="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
            <div className="flex justify-between items-center mt-2 text-xs">
              <span className="text-gray-600">
                {motivo.length < 10 ? (
                  <span className="text-red-600 font-semibold">Faltam {10 - motivo.length} caracteres</span>
                ) : (
                  <span className="text-green-600">Valido</span>
                )}
              </span>
              <span className="text-gray-500">{motivo.length}/500</span>
            </div>
          </div>

          {error ? <Alert variant="danger" message={error} /> : null}

          <div className="bg-gray-50 p-3 rounded text-sm space-y-1">
            <p className="font-medium text-gray-900">Informacoes do cancelamento:</p>
            <p className="text-gray-700">
              <span className="font-medium">Data/Hora:</span> {new Date().toLocaleString('pt-BR')}
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
          <Button onClick={onClose} variant="secondary" disabled={isLoading}>
            Nao, Manter Nota
          </Button>
          <Button onClick={() => void handleConfirm()} variant="danger" disabled={motivo.length < 10 || isLoading}>
            {isLoading ? (
              <>
                <span className="animate-spin mr-2">⏳</span>
                Cancelando...
              </>
            ) : (
              <>
                <X size={16} className="mr-2" />
                Sim, Cancelar Nota
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
