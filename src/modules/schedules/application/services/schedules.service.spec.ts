import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { createPrismaServiceMock } from '../../../../test/service-test-kit';

import { SchedulesService } from './schedules.service';

describe('SchedulesService', () => {
  let service: SchedulesService;

  const prismaMock: any = createPrismaServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.schedule = {
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn()
    };
    prismaMock.$transaction.mockResolvedValue([]);

    prismaMock.schedule.findMany.mockResolvedValue([{ id: 'schedule-1' }]);
    prismaMock.schedule.count.mockResolvedValue(1);
    prismaMock.schedule.findUnique.mockResolvedValue({
      id: 'schedule-1',
      confirmationStatus: 'PENDING'
    });
    prismaMock.schedule.update.mockResolvedValue({
      id: 'schedule-1',
      confirmationStatus: 'CONFIRMED'
    });

    const module = await Test.createTestingModule({
      providers: [{ provide: PrismaService, useValue: prismaMock }, SchedulesService]
    }).compile();

    service = module.get(SchedulesService);
  });

  it('deve listar agendamentos com paginação e filtros', async () => {
    prismaMock.$transaction.mockResolvedValueOnce([[{ id: 'schedule-1' }], 1]);

    const result = await service.list({
      page: 2,
      limit: 10,
      technicianId: 'tech-1',
      teamId: 'team-1',
      status: 'OPEN',
      startDate: '2026-06-01',
      endDate: '2026-06-30'
    } as any);

    expect(result).toEqual({ items: [{ id: 'schedule-1' }], total: 1 });
    expect(prismaMock.schedule.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          technicianId: 'tech-1',
          teamId: 'team-1',
          serviceOrder: { status: 'OPEN' }
        }),
        skip: 10,
        take: 10
      })
    );
  });

  it('deve lançar erro quando o agendamento não existir', async () => {
    prismaMock.schedule.findUnique.mockResolvedValueOnce(null);

    await expect(service.findById('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve confirmar agendamento existente', async () => {
    const result = await service.confirm('schedule-1');

    expect(result).toEqual({ message: 'Agendamento confirmado com sucesso' });
    expect(prismaMock.schedule.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'schedule-1' },
        data: expect.objectContaining({
          confirmationStatus: 'CONFIRMED',
          confirmedAt: expect.any(Date)
        })
      })
    );
  });
});
