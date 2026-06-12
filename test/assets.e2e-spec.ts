import { randomUUID } from 'crypto';

import type { CanActivate, ExecutionContext, INestApplication } from '@nestjs/common';
import { Injectable, ValidationPipe } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test, type TestingModule } from '@nestjs/testing';
import * as request from 'supertest';

import { PrismaService } from '../src/infrastructure/prisma/prisma.service';
import { AssetsService } from '../src/modules/assets/application/services/assets.service';
import { AssetsController } from '../src/modules/assets/presentation/controllers/assets.controller';
import { AuditService } from '../src/modules/audit/application/services/audit.service';

type AssetRecord = {
  id: string;
  code: string;
  name: string;
  category: string;
  description?: string;
  serialNumber?: string;
  brand?: string;
  model?: string;
  status: string;
  condition: string;
  acquisitionDate?: Date;
  acquisitionCost?: number;
  warrantyUntil?: Date;
  depreciationEndDate?: Date;
  location?: string;
  supplierId?: string;
  clientId?: string;
  contractId?: string;
  assignedTeamId?: string;
  assignedTechnicianId?: string;
  nextPreventiveAt?: Date;
  lastMaintenanceAt?: Date;
  active: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  maintenances?: unknown[];
  inventoryTransactions?: unknown[];
};

describe('Assets (e2e)', () => {
  let app: INestApplication;
  const assets = new Map<string, AssetRecord>();

  const mockActor = {
    sub: 'user-123',
    email: 'admin@test.com',
    fullName: 'Admin User',
    status: 'ACTIVE',
    mustChangePassword: false,
    roles: ['SUPER_ADMIN'],
    permissions: ['assets:create']
  };

  const mockAuditService = {
    register: jest.fn()
  };

  const mockPrisma: any = {
    asset: {
      findUnique: jest.fn(async ({ where }: { where: { code?: string } }) => {
        if (where.code) {
          return Array.from(assets.values()).find((asset) => asset.code === where.code) ?? null;
        }
        return null;
      }),
      findFirst: jest.fn(async ({ where, select }: any) => {
        const asset = Array.from(assets.values()).find((item) => {
          if (where.id && item.id !== where.id) return false;
          if (where.deletedAt === null && item.deletedAt !== null && item.deletedAt !== undefined) return false;
          if (where.serialNumber && item.serialNumber !== where.serialNumber) return false;
          return true;
        });

        if (!asset) {
          return null;
        }

        if (select?.id) {
          return { id: asset.id };
        }

        return {
          ...asset,
          supplier: asset.supplierId ? { id: asset.supplierId, name: 'Fornecedor E2E', taxId: '00000000000000' } : null,
          maintenances: asset.maintenances ?? [],
          inventoryTransactions: asset.inventoryTransactions ?? []
        };
      }),
      create: jest.fn(async ({ data }: any) => {
        const id = randomUUID();
        const now = new Date();
        const asset: AssetRecord = {
          id,
          code: data.code,
          name: data.name,
          category: data.category,
          description: data.description,
          serialNumber: data.serialNumber,
          brand: data.brand,
          model: data.model,
          status: data.status ?? 'IN_STOCK',
          condition: data.condition ?? 'GOOD',
          acquisitionDate: data.acquisitionDate,
          acquisitionCost: data.acquisitionCost,
          warrantyUntil: data.warrantyUntil,
          depreciationEndDate: data.depreciationEndDate,
          location: data.location,
          supplierId: data.supplierId,
          clientId: data.clientId,
          contractId: data.contractId,
          assignedTeamId: data.assignedTeamId,
          assignedTechnicianId: data.assignedTechnicianId,
          nextPreventiveAt: data.nextPreventiveAt,
          lastMaintenanceAt: data.lastMaintenanceAt,
          active: data.active ?? true,
          deletedAt: null,
          createdAt: now,
          updatedAt: now
        };

        assets.set(id, asset);
        return {
          ...asset,
          supplier: null,
          maintenances: [],
          inventoryTransactions: []
        };
      }),
      findMany: jest.fn(async ({ where }: any) => {
        return Array.from(assets.values()).filter((asset) => {
          if (where.deletedAt === null && asset.deletedAt !== null && asset.deletedAt !== undefined) return false;
          if (where.status && asset.status !== where.status) return false;
          if (where.category && asset.category !== where.category) return false;
          if (where.supplierId && asset.supplierId !== where.supplierId) return false;
          if (typeof where.active === 'boolean' && asset.active !== where.active) return false;
          if (where.OR?.length) {
            const search = String(where.OR[0]?.code?.contains ?? '').toLowerCase();
            const haystack = [asset.code, asset.name, asset.serialNumber, asset.brand, asset.model]
              .filter(Boolean)
              .join(' ')
              .toLowerCase();
            return haystack.includes(search);
          }
          return true;
        }).map((asset) => ({
          ...asset,
          supplier: asset.supplierId ? { id: asset.supplierId, name: 'Fornecedor E2E', taxId: '00000000000000' } : null
        }));
      }),
      count: jest.fn(async ({ where }: any) => {
        const items = await mockPrisma.asset.findMany({ where });
        return items.length;
      }),
      update: jest.fn(async ({ where, data }: any) => {
        const current = assets.get(where.id);
        if (!current) {
          throw new Error('Asset not found');
        }

        const patch = Object.fromEntries(
          Object.entries(data).filter(([, value]) => value !== undefined)
        );
        const updated = {
          ...current,
          ...patch,
          updatedAt: new Date()
        };
        assets.set(where.id, updated);

        return {
          ...updated,
          supplier: updated.supplierId ? { id: updated.supplierId, name: 'Fornecedor E2E', taxId: '00000000000000' } : null,
          maintenances: updated.maintenances ?? [],
          inventoryTransactions: updated.inventoryTransactions ?? []
        };
      })
    },
    assetMaintenance: {
      create: jest.fn(async ({ data }: any) => {
        const asset = assets.get(data.assetId);
        if (!asset) {
          throw new Error('Asset not found');
        }

        const maintenance = {
          id: randomUUID(),
          ...data,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        asset.maintenances = [...(asset.maintenances ?? []), maintenance];
        assets.set(asset.id, asset);
        return maintenance;
      })
    },
    inventoryTransaction: {
      create: jest.fn(async ({ data }: any) => {
        const asset = assets.get(data.assetId);
        if (!asset) {
          throw new Error('Asset not found');
        }

        const transaction = {
          id: randomUUID(),
          ...data,
          createdAt: new Date()
        };
        asset.inventoryTransactions = [...(asset.inventoryTransactions ?? []), transaction];
        assets.set(asset.id, asset);
        return transaction;
      })
    },
    $transaction: jest.fn(async (operations: Promise<unknown>[]) => Promise.all(operations))
  };

  @Injectable()
  class AllowAllGuard implements CanActivate {
    canActivate(context: ExecutionContext): boolean {
      const request = context.switchToHttp().getRequest<{ user?: typeof mockActor }>();
      request.user = mockActor;
      return true;
    }
  }

  beforeEach(() => {
    jest.clearAllMocks();
    assets.clear();
  });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AssetsController],
      providers: [
        AssetsService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: AuditService, useValue: mockAuditService },
        { provide: APP_GUARD, useClass: AllowAllGuard }
      ]
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true
      })
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('should create, list, update, retrieve and soft delete an asset', async () => {
    const uniqueSuffix = Date.now();
    const createDto = {
      code: `E2E-ASSET-${uniqueSuffix}`,
      name: 'E2E Asset',
      category: 'TI',
      serialNumber: `SN-${uniqueSuffix}`,
      brand: 'Dell',
      model: 'Latitude',
      location: 'Warehouse A',
      active: true
    };

    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/assets')
      .send(createDto);

    expect(createResponse.status).toBe(201);
    expect(createResponse.body).toHaveProperty('id');
    expect(createResponse.body.code).toBe(createDto.code);
    expect(createResponse.body.name).toBe(createDto.name);
    expect(createResponse.body.active).toBe(true);

    const assetId = createResponse.body.id;

    const listResponse = await request(app.getHttpServer()).get(
      `/api/v1/assets?search=${encodeURIComponent(createDto.code)}`
    );

    expect(listResponse.status).toBe(200);
    expect(Array.isArray(listResponse.body.items)).toBe(true);
    expect(
      listResponse.body.items.some((asset: { id: string }) => asset.id === assetId)
    ).toBe(true);

    const detailResponse = await request(app.getHttpServer())
      .get(`/api/v1/assets/${assetId}`);

    expect(detailResponse.status).toBe(200);
    expect(detailResponse.body.id).toBe(assetId);
    expect(detailResponse.body.code).toBe(createDto.code);

    const updateResponse = await request(app.getHttpServer())
      .patch(`/api/v1/assets/${assetId}`)
      .send({
        name: 'E2E Asset Updated',
        location: 'Warehouse B',
        active: false
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.name).toBe('E2E Asset Updated');
    expect(updateResponse.body.location).toBe('Warehouse B');
    expect(updateResponse.body.active).toBe(false);

    const deleteResponse = await request(app.getHttpServer())
      .delete(`/api/v1/assets/${assetId}`);

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.message).toBe('Ativo removido com sucesso');

    const deletedDetailResponse = await request(app.getHttpServer())
      .get(`/api/v1/assets/${assetId}`);

    expect(deletedDetailResponse.status).toBe(404);
  });

  it('should reject invalid payloads with validation errors', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/v1/assets')
      .send({
        name: 'Missing code and category'
      });

    expect(response.status).toBe(400);
  });
});
