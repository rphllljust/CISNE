import type { ServiceOrderCatalogResponse } from '@/features/service-orders/api/service-orders.api';

export type ServiceOrderSectorId = 'RENTAL' | 'TRANSPORT' | 'MARITIME';

export interface ServiceOrderFieldDefinition {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'datetime-local' | 'date';
  placeholder?: string;
}

export const rentalFields: ServiceOrderFieldDefinition[] = [
  { key: 'rentalItemType', label: 'Tipo de item locado' },
  { key: 'rentalItemName', label: 'Nome/descrição do item' },
  { key: 'rentalAssetCode', label: 'Código/patrimônio' },
  { key: 'rentalPlate', label: 'Placa', placeholder: 'Ex.: ABC1D23' },
  { key: 'rentalBrand', label: 'Marca' },
  { key: 'rentalModel', label: 'Modelo' },
  { key: 'rentalYear', label: 'Ano', type: 'number' },
  { key: 'rentalQuantity', label: 'Quantidade', type: 'number' },
  { key: 'rentalPickupDate', label: 'Data de retirada', type: 'datetime-local' },
  { key: 'rentalExpectedReturnDate', label: 'Devolução prevista', type: 'datetime-local' },
  { key: 'rentalActualReturnDate', label: 'Devolução real', type: 'datetime-local' },
  { key: 'rentalDailyValue', label: 'Valor diário', type: 'number' },
  { key: 'rentalWeeklyValue', label: 'Valor semanal', type: 'number' },
  { key: 'rentalMonthlyValue', label: 'Valor mensal', type: 'number' },
  { key: 'rentalEstimatedTotal', label: 'Valor total previsto', type: 'number' },
  { key: 'rentalDeliveryCondition', label: 'Condição na entrega' },
  { key: 'rentalReturnCondition', label: 'Condição na devolução' },
  { key: 'rentalDeliveryChecklist', label: 'Checklist de entrega' },
  { key: 'rentalReturnChecklist', label: 'Checklist de devolução' },
  { key: 'rentalPickupResponsible', label: 'Responsável pela retirada' },
  { key: 'rentalReturnResponsible', label: 'Responsável pela devolução' }
];

export const transportFields: ServiceOrderFieldDefinition[] = [
  { key: 'transportType', label: 'Tipo de transporte' },
  { key: 'cargoType', label: 'Tipo de carga' },
  { key: 'cargoWeight', label: 'Peso aproximado', type: 'number' },
  { key: 'cargoVolume', label: 'Volume aproximado', type: 'number' },
  { key: 'cargoVolumesQty', label: 'Quantidade de volumes', type: 'number' },
  { key: 'transportOrigin', label: 'Origem' },
  { key: 'transportDestination', label: 'Destino' },
  { key: 'pickupAddress', label: 'Endereço de coleta' },
  { key: 'deliveryAddress', label: 'Endereço de entrega' },
  { key: 'pickupDateTime', label: 'Data e hora da coleta', type: 'datetime-local' },
  { key: 'deliveryDateTime', label: 'Previsão de entrega', type: 'datetime-local' },
  { key: 'driverResponsible', label: 'Motorista responsável' },
  { key: 'vehicleUsed', label: 'Veículo utilizado' },
  { key: 'vehiclePlate', label: 'Placa' },
  { key: 'trailerInfo', label: 'Reboque/carreta' },
  { key: 'odometerStart', label: 'Quilometragem inicial', type: 'number' },
  { key: 'odometerEnd', label: 'Quilometragem final', type: 'number' },
  { key: 'freightValue', label: 'Valor do frete', type: 'number' },
  { key: 'tollsValue', label: 'Pedágios', type: 'number' },
  { key: 'extraExpenses', label: 'Despesas adicionais', type: 'number' },
  { key: 'cargoNotes', label: 'Observações da carga' }
];

export const maritimeFields: ServiceOrderFieldDefinition[] = [
  { key: 'maritimeSupportType', label: 'Tipo de apoio marítimo' },
  { key: 'vesselUsed', label: 'Embarcação utilizada' },
  { key: 'maritimeOrigin', label: 'Local de origem' },
  { key: 'maritimeDestination', label: 'Local de destino/operação' },
  { key: 'maritimeArea', label: 'Área marítima/portuária' },
  { key: 'maritimeStartAt', label: 'Data e hora de início', type: 'datetime-local' },
  { key: 'maritimeEndAt', label: 'Data e hora de término prevista', type: 'datetime-local' },
  { key: 'crewResponsible', label: 'Tripulação/responsáveis' },
  { key: 'operationDescription', label: 'Descrição da operação' },
  { key: 'supportEquipment', label: 'Equipamentos de apoio' },
  { key: 'maritimeServiceValue', label: 'Valor do serviço', type: 'number' },
  { key: 'operationalNotes', label: 'Observações operacionais' }
];

export const serviceOrderSectorNames: Record<ServiceOrderSectorId, string> = {
  RENTAL: 'Locação e Aluguel',
  TRANSPORT: 'Transportes e Logística',
  MARITIME: 'Navegação de Apoio Marítimo'
};

export function resolveSectorFromCategoryName(categoryName?: string | null): ServiceOrderSectorId {
  const normalized = (categoryName ?? '').toLowerCase();

  if (normalized.includes('loca')) {
    return 'RENTAL';
  }

  if (normalized.includes('trans')) {
    return 'TRANSPORT';
  }

  return 'MARITIME';
}

export function getFieldsForSector(sector: ServiceOrderSectorId): ServiceOrderFieldDefinition[] {
  if (sector === 'RENTAL') return rentalFields;
  if (sector === 'TRANSPORT') return transportFields;
  return maritimeFields;
}

export function groupServiceTypesByCategory(catalog?: ServiceOrderCatalogResponse) {
  const categories = catalog?.categories ?? [];
  const serviceTypes = catalog?.serviceTypes ?? [];

  return categories.map((category) => ({
    ...category,
    serviceTypes: serviceTypes.filter((serviceType) => serviceType.categoryId === category.id)
  }));
}
