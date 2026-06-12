import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { makeGloss } from '../../../../test/factories/critical-modules.factory';

import { GlossService } from './gloss.service';

describe('GlossService', () => {
  let service: GlossService;

  const prismaMock = {
    gloss: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn()
    }
  } as any;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      providers: [
        GlossService,
        { provide: PrismaService, useValue: prismaMock }
      ]
    }).compile();

    service = module.get(GlossService);
  });

  it('deve bloquear glosa com valor aprovado acima do cobrado', async () => {
    await expect(
      service.create({
        valorCobrado: 100,
        valorAprovado: 120,
        motivo: 'Erro'
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve criar glosa em status pendente', async () => {
    prismaMock.gloss.create.mockResolvedValue(makeGloss());

    const result = await service.create({
      valorCobrado: 500,
      valorAprovado: 400,
      motivo: 'Glosa parcial'
    });

    expect(prismaMock.gloss.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          status: 'PENDENTE',
          valorCobrado: 500,
          valorAprovado: 400
        })
      })
    );
    expect(result.id).toBe('gloss-1');
  });

  it('deve lançar erro quando glosa nao existir', async () => {
    prismaMock.gloss.findUnique.mockResolvedValue(null);

    await expect(service.findOne('missing')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('deve bloquear update quando status nao for pendente', async () => {
    prismaMock.gloss.findUnique.mockResolvedValue(makeGloss({ status: 'APROVADA' }));

    await expect(
      service.update('gloss-1', {
        motivo: 'Alteracao'
      })
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('deve aprovar glosa com data de aprovacao', async () => {
    prismaMock.gloss.findUnique.mockResolvedValue(makeGloss());
    prismaMock.gloss.update.mockResolvedValue(makeGloss({ status: 'APROVADA' }));

    const result = await service.approve('gloss-1');

    expect(prismaMock.gloss.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'gloss-1' },
        data: expect.objectContaining({
          status: 'APROVADA'
        })
      })
    );
    expect(result.status).toBe('APROVADA');
  });
});
