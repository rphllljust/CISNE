import type { AssetCondition, AssetStatus, InventoryTransactionType, MaintenanceStatus, MaintenanceType } from '../api/assets.api';

export const assetStatusLabel: Record<AssetStatus, string> = {
  IN_STOCK: 'Em estoque',
  IN_USE: 'Em uso',
  MAINTENANCE: 'Em manutenção',
  RETIRED: 'Fora de uso',
  DISPOSED: 'Baixado'
};

export const assetStatusTone: Record<AssetStatus, 'green' | 'gray' | 'orange' | 'red'> = {
  IN_STOCK: 'green',
  IN_USE: 'green',
  MAINTENANCE: 'orange',
  RETIRED: 'gray',
  DISPOSED: 'red'
};

export const assetConditionLabel: Record<AssetCondition, string> = {
  NEW: 'Novo',
  GOOD: 'Bom',
  FAIR: 'Regular',
  POOR: 'Ruim',
  DAMAGED: 'Danificado'
};

export const assetConditionTone: Record<AssetCondition, 'green' | 'blue' | 'orange' | 'red' | 'gray'> = {
  NEW: 'blue',
  GOOD: 'green',
  FAIR: 'orange',
  POOR: 'red',
  DAMAGED: 'red'
};

export const assetCategoryOptions = [
  { value: 'MÁQUINA', label: 'Máquina' },
  { value: 'EQUIPAMENTO', label: 'Equipamento' },
  { value: 'VEÍCULO', label: 'Veículo' },
  { value: 'AUTOMÓVEL', label: 'Automóvel' },
  { value: 'CAMINHÃO', label: 'Caminhão' },
  { value: 'FERRAMENTA', label: 'Ferramenta' },
  { value: 'EMBARCAÇÃO', label: 'Embarcação' },
  { value: 'ITEM DE APOIO OPERACIONAL', label: 'Item de apoio operacional' },
  { value: 'ITEM ADMINISTRATIVO', label: 'Item administrativo' },
  { value: 'OUTRO', label: 'Outro' }
];

export const inventoryTransactionLabel: Record<InventoryTransactionType, string> = {
  INBOUND: 'Entrada',
  OUTBOUND: 'Saída',
  ADJUSTMENT: 'Ajuste',
  TRANSFER: 'Transferência'
};

export const inventoryTransactionTone: Record<InventoryTransactionType, 'blue' | 'green' | 'orange' | 'gray'> = {
  INBOUND: 'green',
  OUTBOUND: 'orange',
  ADJUSTMENT: 'gray',
  TRANSFER: 'blue'
};

export const maintenanceTypeLabel: Record<MaintenanceType, string> = {
  PREVENTIVE: 'Preventiva',
  CORRECTIVE: 'Corretiva',
  INSPECTION: 'Inspeção',
  CALIBRATION: 'Calibração'
};

export const maintenanceStatusLabel: Record<MaintenanceStatus, string> = {
  SCHEDULED: 'Programada',
  IN_PROGRESS: 'Em andamento',
  COMPLETED: 'Concluída',
  CANCELED: 'Cancelada'
};

export const maintenanceStatusTone: Record<MaintenanceStatus, 'blue' | 'orange' | 'green' | 'gray'> = {
  SCHEDULED: 'blue',
  IN_PROGRESS: 'orange',
  COMPLETED: 'green',
  CANCELED: 'gray'
};
