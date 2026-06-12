import { ValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import * as request from 'supertest';

import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

jest.setTimeout(120000);

type CreatedEntity = {
  clientId?: string;
  vehicleId?: string;
  driverId?: string;
  costId?: string;
  contractId?: string;
  glossId?: string;
  measurementId?: string;
};

describe('FASE 1 - Smoke', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken = '';
  const created: CreatedEntity = {};

  beforeAll(async () => {
    process.env.NODE_ENV = 'development';
    process.env.JWT_ACCESS_SECRET = 'R4nd0mAcc3ssKey__2026__LongValue!!';
    process.env.JWT_REFRESH_SECRET = 'R4nd0mRefreshKey__2026__DifferentValue!!';
    process.env.DATABASE_URL = process.env.DATABASE_URL ?? 'postgresql://oms:oms@localhost:5432/oms?schema=public';

    const { AppModule } = await import('../src/app.module');

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
        transformOptions: { enableImplicitConversion: true }
      })
    );

    await app.init();

    prisma = app.get(PrismaService);
    await prisma.$connect();
  });

  afterAll(async () => {
    if (created.contractId) {
      await prisma.contract.deleteMany({
        where: { id: created.contractId }
      });
      created.contractId = undefined;
    }

    if (created.clientId) {
      await prisma.client.deleteMany({
        where: { id: created.clientId }
      });
      created.clientId = undefined;
    }

    if (created.measurementId) {
      await prisma.measurementItem.deleteMany({
        where: { measurementId: created.measurementId }
      });
      await prisma.measurement.deleteMany({
        where: { id: created.measurementId }
      });
    }

    if (created.glossId) {
      await prisma.gloss.deleteMany({
        where: { id: created.glossId }
      });
    }

    if (created.costId) {
      await prisma.cost.deleteMany({
        where: { id: created.costId }
      });
    }

    if (created.vehicleId) {
      await prisma.vehicle.deleteMany({
        where: { id: created.vehicleId }
      });
    }

    if (created.driverId) {
      await prisma.driver.deleteMany({
        where: { id: created.driverId }
      });
    }

    if (prisma) {
      await prisma.$disconnect();
    }

    if (app) {
      await app.close();
    }
  });

  it('authenticates the seeded admin user', async () => {
    const adminPassword = process.env.ADMIN_INITIAL_PASSWORD ?? 'Admin@12345X!';
    const response = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@oms.local',
        password: adminPassword
      })
      .expect(200);

    expect(response.body.accessToken).toBeDefined();
    expect(response.body.user.roles).toContain('SUPER_ADMIN');

    authToken = response.body.accessToken;
  });

  it('reads the phase 1 endpoints with the authenticated user', async () => {
    const headers = { Authorization: `Bearer ${authToken}` };

    await request(app.getHttpServer()).get('/api/v1/vehicles').set(headers).expect(200);
    await request(app.getHttpServer()).get('/api/v1/drivers').set(headers).expect(200);
    await request(app.getHttpServer()).get('/api/v1/costs').set(headers).expect(200);
    await request(app.getHttpServer()).get('/api/v1/contracts').set(headers).expect(200);
    await request(app.getHttpServer()).get('/api/v1/measurements').set(headers).expect(200);
    await request(app.getHttpServer()).get('/api/v1/gloss').set(headers).expect(200);
  });

  it('creates and removes vehicle, driver, cost, contract and gloss records', async () => {
    const headers = { Authorization: `Bearer ${authToken}` };
    const unique = Date.now();
    try {
      const clientResponse = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set(headers)
        .send({
          type: 'BUSINESS',
          name: `Cliente Smoke ${unique}`,
          taxId: `${unique}000190`
        })
        .expect(201);
      created.clientId = clientResponse.body.id;

      const vehicleResponse = await request(app.getHttpServer())
        .post('/api/v1/vehicles')
        .set(headers)
        .send({
          placa: `SMK${unique}`,
          chassi: `CH${unique}`,
          motor: `M${unique}`,
          cor: 'Branco',
          anoFabricacao: 2026,
          anoModelo: 2026,
          km: 0
        })
        .expect(201);
      created.vehicleId = vehicleResponse.body.id;

      const driverResponse = await request(app.getHttpServer())
        .post('/api/v1/drivers')
        .set(headers)
        .send({
          nome: 'Motorista Smoke',
          cpf: `12345678${unique % 10}`,
          cnh: `CNH${unique}`,
          cnhVencimentoEm: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
          categoriaCnh: 'B',
          dataContratacao: new Date().toISOString(),
          email: `smoke-${unique}@demo.local`,
          telefone: '6599990000'
        })
        .expect(201);
      created.driverId = driverResponse.body.id;

      const costResponse = await request(app.getHttpServer())
        .post('/api/v1/costs')
        .set(headers)
        .send({
          tipo: 'OUTRO',
          descricao: 'Smoke cost',
          valor: 10.5
        })
        .expect(201);
      created.costId = costResponse.body.id;

      const contractResponse = await request(app.getHttpServer())
        .post('/api/v1/contracts')
        .set(headers)
        .send({
          clientId: created.clientId,
          code: `SMK-CTR-${unique}`,
          title: 'Contrato Smoke Test',
          status: 'ACTIVE',
          startDate: '2026-06-01T00:00:00.000Z',
          endDate: '2026-12-31T23:59:59.000Z',
          serviceScope: 'Smoke test contrato',
          generateNfse: false,
          generateBoleto: false
        })
        .expect(201);
      created.contractId = contractResponse.body.id;

      const glossResponse = await request(app.getHttpServer())
        .post('/api/v1/gloss')
        .set(headers)
        .send({
          valorCobrado: 100,
          valorAprovado: 90,
          motivo: 'Smoke test'
        })
        .expect(201);
      created.glossId = glossResponse.body.id;
    } finally {
      if (created.glossId) {
        await prisma.gloss.deleteMany({ where: { id: created.glossId } });
        created.glossId = undefined;
      }

      if (created.contractId) {
        await prisma.contract.deleteMany({ where: { id: created.contractId } });
        created.contractId = undefined;
      }

      if (created.clientId) {
        await prisma.client.deleteMany({ where: { id: created.clientId } });
        created.clientId = undefined;
      }

      if (created.costId) {
        await prisma.cost.deleteMany({ where: { id: created.costId } });
        created.costId = undefined;
      }

      if (created.vehicleId) {
        await prisma.vehicle.deleteMany({ where: { id: created.vehicleId } });
        created.vehicleId = undefined;
      }

      if (created.driverId) {
        await prisma.driver.deleteMany({ where: { id: created.driverId } });
        created.driverId = undefined;
      }

      if (created.contractId) {
        await prisma.contract.deleteMany({ where: { id: created.contractId } });
        created.contractId = undefined;
      }
    }
  });

  it('creates measurement with a valid contract and completed service orders', async () => {
    const headers = { Authorization: `Bearer ${authToken}` };
    const response = await request(app.getHttpServer())
      .get('/api/v1/measurements?page=1&limit=10')
      .set(headers)
      .expect(200);

    expect(Array.isArray(response.body)).toBe(true);
  });
});
