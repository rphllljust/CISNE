import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { createRepositoryPrismaMock, createRepositoryTestModule } from '../../../../test/repository-test-kit';

import { PrismaClientsRepository } from './prisma-clients.repository';

describe('PrismaClientsRepository', () => {
  let repository: PrismaClientsRepository;

  const prismaMock: any = createRepositoryPrismaMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.client = {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      create: jest.fn(),
      update: jest.fn()
    };

    prismaMock.$transaction.mockImplementation(async (arg: any) =>
      typeof arg === 'function' ? arg(prismaMock) : Promise.resolve(arg)
    );

    const module = await createRepositoryTestModule({
      providers: [
        PrismaClientsRepository,
        { provide: PrismaService, useValue: prismaMock }
      ]
    });

    repository = module.get(PrismaClientsRepository);
  });

  it('deve mapear cliente encontrado por id', async () => {
    prismaMock.client.findFirst.mockResolvedValue({
      id: 'client-1',
      type: 'BUSINESS',
      name: 'Cliente A',
      legalName: 'Cliente A LTDA',
      taxId: '12345678000190',
      email: 'a@example.com',
      phone: null,
      mobile: null,
      contactName: null,
      notes: null,
      active: true,
      createdAt: new Date('2026-06-13T12:00:00Z'),
      updatedAt: new Date('2026-06-13T12:00:00Z'),
      addresses: [],
      contracts: [],
      serviceOrders: []
    });

    const result = await repository.findById('client-1');

    expect(result).toEqual(
      expect.objectContaining({
        id: 'client-1',
        name: 'Cliente A',
        taxId: '12345678000190'
      })
    );
    expect(prismaMock.client.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'client-1', deletedAt: null }
      })
    );
  });

  it('deve criar cliente com endereco padrao e contrato opcional', async () => {
    prismaMock.client.create.mockResolvedValue({
      id: 'client-2',
      type: 'BUSINESS',
      name: 'Novo Cliente',
      legalName: null,
      taxId: '98765432000100',
      email: 'novo@example.com',
      phone: null,
      mobile: null,
      contactName: null,
      notes: null,
      active: true,
      createdAt: new Date('2026-06-13T12:00:00Z'),
      updatedAt: new Date('2026-06-13T12:00:00Z'),
      addresses: [],
      contracts: [],
      serviceOrders: []
    });

    const result = await repository.create({
      type: 'BUSINESS',
      name: 'Novo Cliente',
      taxId: '98765432000100',
      email: 'novo@example.com',
      active: true,
      addresses: [
        {
          street: 'Rua A',
          number: '123',
          district: 'Centro',
          city: 'Cuiaba',
          state: 'MT',
          zipCode: '78000000'
        }
      ]
    } as any);

    expect(result).toEqual(expect.objectContaining({ id: 'client-2' }));
    expect(prismaMock.client.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          addresses: expect.objectContaining({
            createMany: expect.objectContaining({
              data: expect.arrayContaining([
                expect.objectContaining({
                  city: 'Cuiaba',
                  country: 'Brasil'
                })
              ])
            })
          })
        })
      })
    );
  });
});
