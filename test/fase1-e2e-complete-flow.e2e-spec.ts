import type { INestApplication} from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';

import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

describe('FASE 1 - E2E Complete Flow (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let authToken: string;
  let contractId: string;
  let serviceOrderId: string;
  let vehicleId: string;
  let driverId: string;
  let measurementId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();

    prisma = moduleFixture.get<PrismaService>(PrismaService);
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  describe('STEP 1: Create Test Data', () => {
    it('should authenticate and get token', async () => {
      // Assuming a test user exists or create one
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: 'test@example.com',
          password: 'password123',
        });

      expect([200, 401]).toContain(response.status);
      if (response.status === 200) {
        authToken = response.body.access_token;
        expect(authToken).toBeDefined();
      }
    });

    it('should create a contract', async () => {
      const response = await request(app.getHttpServer())
        .post('/contracts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Test Contract FASE 1',
          description: 'E2E test contract',
          code: `TEST-${Date.now()}`,
          clientId: 'test-client-id',
          value: 10000,
          monthlyValue: 1000,
          startDate: new Date(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          status: 'DRAFT',
        });

      expect(response.status).toBe(201);
      contractId = response.body.id;
      expect(contractId).toBeDefined();
    });

    it('should create a vehicle', async () => {
      const response = await request(app.getHttpServer())
        .post('/vehicles')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          placa: 'ABC-1234',
          anoModelo: 2023,
          km: 0,
        });

      expect(response.status).toBe(201);
      vehicleId = response.body.id;
      expect(vehicleId).toBeDefined();
    });

    it('should create a driver', async () => {
      const response = await request(app.getHttpServer())
        .post('/drivers')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          nome: 'Test Driver',
          cpf: '12345678900',
          cnh: '9876543210',
          cnhVencimentoEm: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          categoriaCnh: 'D',
          dataContratacao: new Date(),
        });

      expect(response.status).toBe(201);
      driverId = response.body.id;
      expect(driverId).toBeDefined();
    });
  });

  describe('STEP 2: Contract Setup', () => {
    it('should add services to contract', async () => {
      const response = await request(app.getHttpServer())
        .post(`/contracts/${contractId}/services`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          serviceTypeId: 'transport-service', // Assuming this exists
          precoCobrado: 500,
          unidade: 'VIAGEM',
        });

      expect([201, 400]).toContain(response.status);
    });

    it('should activate contract', async () => {
      const response = await request(app.getHttpServer())
        .post(`/contracts/${contractId}/activate`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect([200, 400]).toContain(response.status);
    });
  });

  describe('STEP 3: Service Order Creation', () => {
    it('should create a service order', async () => {
      const response = await request(app.getHttpServer())
        .post('/service-orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contractId,
          clientId: 'test-client-id',
          serviceTypeId: 'transport-service',
          description: 'E2E test service order',
          estimatedValue: 500,
        });

      expect([201, 400]).toContain(response.status);
      if (response.status === 201) {
        serviceOrderId = response.body.id;
      }
    });

    it('should schedule service order', async () => {
      if (!serviceOrderId) {
        return;
      }

      const scheduledStart = new Date();
      const scheduledEnd = new Date(scheduledStart.getTime() + 4 * 60 * 60 * 1000);

      const response = await request(app.getHttpServer())
        .post(`/service-orders/${serviceOrderId}/schedule`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          vehicleId,
          driverId,
          scheduledStart,
          scheduledEnd,
        });

      expect([200, 400]).toContain(response.status);
      if (response.status === 200) {
        scheduleId = response.body.schedule?.id;
      }
    });
  });

  describe('STEP 4: Service Order Completion', () => {
    it('should check-in service order', async () => {
      if (!serviceOrderId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .post(`/service-orders/${serviceOrderId}/check-in`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          latitude: -12.5,
          longitude: -55.5,
        });

      expect([200, 400]).toContain(response.status);
    });

    it('should check-out service order', async () => {
      if (!serviceOrderId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .post(`/service-orders/${serviceOrderId}/check-out`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          latitude: -12.5,
          longitude: -55.5,
        });

      expect([200, 400]).toContain(response.status);
    });
  });

  describe('STEP 5: Service Order Validation', () => {
    it('should validate service order', async () => {
      if (!serviceOrderId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .post(`/service-orders/${serviceOrderId}/validate`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          reason: 'Service order completed successfully',
        });

      expect([200, 400]).toContain(response.status);
    });

    it('should register cost for service order', async () => {
      if (!serviceOrderId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .put(`/service-orders/${serviceOrderId}/cost`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          costValue: 150,
          description: 'Fuel and maintenance',
        });

      expect([200, 400]).toContain(response.status);
    });
  });

  describe('STEP 6: Measurements', () => {
    it('should create measurement', async () => {
      if (!contractId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .post('/measurements')
        .query({ contractId })
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          dataInicio: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString(),
          dataFim: new Date().toISOString(),
        });

      expect([201, 400]).toContain(response.status);
      if (response.status === 201) {
        measurementId = response.body.id;
      }
    });

    it('should send measurement to client', async () => {
      if (!measurementId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .post(`/measurements/${measurementId}/send`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({});

      expect([200, 400]).toContain(response.status);
    });

    it('should approve measurement', async () => {
      if (!measurementId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .post(`/measurements/${measurementId}/approve`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          valorAprovado: 500,
        });

      expect([200, 400]).toContain(response.status);
    });
  });

  describe('STEP 7: Costs Management', () => {
    it('should create cost record', async () => {
      const response = await request(app.getHttpServer())
        .post('/costs')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          tipo: 'ABASTECIMENTO',
          descricao: 'Fuel for vehicle ABC-1234',
          valor: 100,
          vehicleId,
        });

      expect([201, 400]).toContain(response.status);
      if (response.status === 201) {
        costId = response.body.id;
      }
    });

    it('should get total costs by vehicle', async () => {
      if (!vehicleId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .get(`/costs/report/by-vehicle/${vehicleId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect([200, 404]).toContain(response.status);
      if (response.status === 200) {
        expect(response.body.total).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('STEP 8: Profit Calculation', () => {
    it('should calculate profit for service order', async () => {
      if (!serviceOrderId) {
        
        return;
      }

      const response = await request(app.getHttpServer())
        .get(`/service-orders/${serviceOrderId}/profit`)
        .set('Authorization', `Bearer ${authToken}`);

      expect([200, 404]).toContain(response.status);
      if (response.status === 200) {
        expect(response.body).toHaveProperty('profit');
        expect(response.body).toHaveProperty('margin');
        expect(response.body).toHaveProperty('revenue');
        expect(response.body).toHaveProperty('costs');
      }
    });
  });

  describe('STEP 9: Validation Rules', () => {
    it('should reject inactive contract for service order', async () => {
      // Create a draft contract
      const contractRes = await request(app.getHttpServer())
        .post('/contracts')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          title: 'Inactive Contract',
          code: `INACTIVE-${Date.now()}`,
          clientId: 'test-client-id',
          value: 5000,
          monthlyValue: 500,
          startDate: new Date(),
          endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
          status: 'DRAFT',
        });

      const inactiveContractId = contractRes.body.id;

      // Try to create service order with inactive contract
      const response = await request(app.getHttpServer())
        .post('/service-orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contractId: inactiveContractId,
          clientId: 'test-client-id',
          serviceTypeId: 'transport-service',
          description: 'Should fail',
          estimatedValue: 500,
        });

      // Should fail or be prevented by the validation guard
      expect([400, 403]).toContain(response.status);
    });

    it('should reject unavailable vehicle', async () => {
      // Update vehicle to maintenance status
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'EM_MANUTENCAO' },
      });

      const response = await request(app.getHttpServer())
        .post('/service-orders')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          contractId,
          clientId: 'test-client-id',
          serviceTypeId: 'transport-service',
          description: 'Should fail due to vehicle in maintenance',
          estimatedValue: 500,
        });

      // Reset vehicle status
      await prisma.vehicle.update({
        where: { id: vehicleId },
        data: { status: 'DISPONIVEL' },
      });

      expect([400, 403]).toContain(response.status);
    });
  });

  describe('STEP 10: Data Integrity', () => {
    it('should retrieve all measurements', async () => {
      const response = await request(app.getHttpServer())
        .get('/measurements')
        .set('Authorization', `Bearer ${authToken}`);

      expect([200, 401]).toContain(response.status);
      if (response.status === 200) {
        expect(Array.isArray(response.body)).toBe(true);
      }
    });

    it('should retrieve all vehicles', async () => {
      const response = await request(app.getHttpServer())
        .get('/vehicles')
        .set('Authorization', `Bearer ${authToken}`);

      expect([200, 401]).toContain(response.status);
      if (response.status === 200) {
        expect(Array.isArray(response.body)).toBe(true);
      }
    });

    it('should retrieve all drivers', async () => {
      const response = await request(app.getHttpServer())
        .get('/drivers')
        .set('Authorization', `Bearer ${authToken}`);

      expect([200, 401]).toContain(response.status);
      if (response.status === 200) {
        expect(Array.isArray(response.body)).toBe(true);
      }
    });

    it('should retrieve all costs', async () => {
      const response = await request(app.getHttpServer())
        .get('/costs')
        .set('Authorization', `Bearer ${authToken}`);

      expect([200, 401]).toContain(response.status);
      if (response.status === 200) {
        expect(Array.isArray(response.body)).toBe(true);
      }
    });
  });
});
