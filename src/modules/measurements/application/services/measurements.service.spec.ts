import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { BusinessRulesService } from '../../../../common/services/business-rules.service';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../../modules/audit/application/services/audit.service';
import {
  makeMeasurement,
  makeServiceOrderForMeasurement
} from '../../../../test/factories/critical-modules.factory';

import { MeasurementsService } from './measurements.service';

describe('MeasurementsService', () => {
  let service: MeasurementsService;

  const prismaMock = {
    contract: {
      findUnique: jest.fn()
    },
    serviceOrder: {
      findMany: jest.fn()
    },
    measurement: {
      create: jest.fn(),
      findUnique: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn()
    },
    measurementItem: {
      create: jest.fn()
    },
    gloss: {
      create: jest.fn()
    }
  } as any;

  const businessRulesMock = {
    validateMeasurementHasValidServiceOrders: jest.fn(),
    validateMeasurementApprovedValue: jest.fn()
  } as any;

  const auditMock = {
    register: jest.fn()
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        MeasurementsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: BusinessRulesService, useValue: businessRulesMock },
        { provide: AuditService, useValue: auditMock }
      ]
    }).compile();

    service = module.get(MeasurementsService);
  });

  it('deve lançar erro quando contrato nao existir', async () => {
    prismaMock.contract.findUnique.mockResolvedValue(null);

    await expect(
      service.create('contract-1', {
        contractId: 'contract-1',
        dataInicio: '2024-02-01',
        dataFim: '2024-02-28'
      } as any, 'user-1')
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve criar mediacao com ordens de servico validas', async () => {
    prismaMock.contract.findUnique.mockResolvedValue({ id: 'contract-1' });
    prismaMock.serviceOrder.findMany
      .mockResolvedValueOnce([makeServiceOrderForMeasurement()])
      .mockResolvedValueOnce([makeServiceOrderForMeasurement()]);
    prismaMock.measurement.create.mockResolvedValue(makeMeasurement({ id: 'measurement-2' }));
    prismaMock.measurement.findUnique.mockResolvedValue(
      makeMeasurement({
        id: 'measurement-2',
        items: [{ id: 'item-1' }]
      })
    );

    const result = await service.create(
      'contract-1',
      {
        dataInicio: '2024-02-01',
        dataFim: '2024-02-28'
      } as any,
      'user-1'
    );

    expect(prismaMock.measurement.create).toHaveBeenCalled();
    expect(prismaMock.measurementItem.create).toHaveBeenCalledTimes(1);
    expect(auditMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'MEASUREMENT_CREATED',
        actorId: 'user-1'
      })
    );
    expect(result.id).toBe('measurement-2');
  });

  it('deve bloquear envio com status invalido', async () => {
    prismaMock.measurement.findUnique.mockResolvedValue(
      makeMeasurement({ status: 'APROVADA' })
    );

    await expect(service.send('measurement-1', 'user-1')).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve aprovar mediacao validando valor', async () => {
    prismaMock.measurement.findUnique.mockResolvedValue(
      makeMeasurement({
        status: 'ENVIADA',
        valorTotal: 1000
      })
    );

    prismaMock.measurement.update.mockResolvedValue(
      makeMeasurement({
        status: 'APROVADA',
        valorAprovado: 900
      })
    );

    const result = await service.approve(
      'measurement-1',
      { valorAprovado: 900 } as any,
      'user-1'
    );

    expect(businessRulesMock.validateMeasurementApprovedValue).toHaveBeenCalledWith(1000, 900);
    expect(result.status).toBe('APROVADA');
  });

  it('deve rejeitar mediacao e registrar motivo', async () => {
    prismaMock.measurement.findUnique.mockResolvedValue(
      makeMeasurement({ status: 'ENVIADA' })
    );
    prismaMock.measurement.update.mockResolvedValue(
      makeMeasurement({ status: 'REJEITADA' })
    );

    const result = await service.reject(
      'measurement-1',
      { motivoRejeicao: 'Erro de conferencia' } as any,
      'user-1'
    );

    expect(prismaMock.measurement.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'measurement-1' },
        data: expect.objectContaining({
          status: 'REJEITADA'
        })
      })
    );
    expect(result.status).toBe('REJEITADA');
  });

  it('deve bloquear faturamento sem aprovacao', async () => {
    prismaMock.measurement.findUnique.mockResolvedValue(
      makeMeasurement({ status: 'ENVIADA' })
    );

    await expect(service.invoice('measurement-1')).rejects.toBeInstanceOf(BadRequestException);
  });
});
