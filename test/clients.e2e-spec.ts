import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import * as request from 'supertest';

import { AppModule } from '../src/app.module';

  describe('Clients (e2e)', () => {
  let app: INestApplication;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule]
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true
      })
    );
    await app.init();

    // Login to get token
    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: process.env.TEST_ADMIN_EMAIL || 'admin@test.com',
        password: process.env.TEST_ADMIN_PASSWORD || 'Admin@123456'
      });

    if (loginResponse.status === 200) {
      accessToken = loginResponse.body.accessToken;
    }
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /clients', () => {
    it('should create client with valid data and return 201', async () => {
      const createDto = {
        type: 'BUSINESS',
        name: 'E2E Test Company',
        taxId: `${Math.floor(Math.random() * 99999999)}000190`,
        email: 'e2e@testcompany.com',
        phone: '1133334444',
        mobile: '11999998888',
        contactName: 'Test Contact',
        active: true
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto);

      expect(response.status).toBe(201);
      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('E2E Test Company');
      expect(response.body.taxId).toBe(createDto.taxId);
      expect(response.body.email).toBe('e2e@testcompany.com');
      expect(response.body.active).toBe(true);
    });

    it('should return 401 when accessing without authentication token', async () => {
      const createDto = {
        type: 'BUSINESS',
        name: 'Unauthorized Test',
        taxId: '12345678000190'
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .send(createDto);

      expect(response.status).toBe(401);
    });

    it('should return 409 when taxId already exists', async () => {
      const taxId = `${Math.floor(Math.random() * 99999999)}000190`;
      const createDto = {
        type: 'BUSINESS',
        name: 'First Company',
        taxId,
        email: 'first@test.com'
      };

      // Create first client
      await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto);

      // Try to create second with same taxId
      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...createDto,
          name: 'Second Company',
          email: 'second@test.com'
        });

      expect(response.status).toBe(409);
    });

    it('should return 400 when required fields are missing', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: 'BUSINESS'
          // missing name, taxId
        });

      expect(response.status).toBe(400);
    });

    it('should return 400 when provided invalid data types', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          type: 'BUSINESS',
          name: 'Test',
          taxId: '12345678000190',
          active: 'yes' // should be boolean
        });

      expect(response.status).toBe(400);
    });
  });

  describe('GET /clients', () => {
    it('should return paginated list of clients', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/clients?page=1&limit=10')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('meta');
      expect(Array.isArray(response.body.items)).toBe(true);
      expect(response.body.meta).toHaveProperty('page');
      expect(response.body.meta).toHaveProperty('limit');
      expect(response.body.meta).toHaveProperty('total');
      expect(response.body.meta).toHaveProperty('totalPages');
    });

    it('should filter clients by search term', async () => {
      // Create a client first
      const createDto = {
        type: 'BUSINESS',
        name: 'Searchable Company',
        taxId: `${Math.floor(Math.random() * 99999999)}000190`,
        email: 'searchable@test.com'
      };

      await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto);

      // Search for it
      const response = await request(app.getHttpServer())
        .get('/api/v1/clients?search=Searchable')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.items.length).toBeGreaterThan(0);
      expect(
        response.body.items.some((c: any) => c.name.includes('Searchable'))
      ).toBe(true);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        '/api/v1/clients'
      );

      expect(response.status).toBe(401);
    });
  });

  describe('GET /clients/:id', () => {
    let createdClientId: string;

    beforeAll(async () => {
      // Create a client for testing
      const createDto = {
        type: 'BUSINESS',
        name: 'Get Test Company',
        taxId: `${Math.floor(Math.random() * 99999999)}000190`,
        email: 'get-test@company.com'
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto);

      createdClientId = response.body.id;
    });

    it('should return client when found', async () => {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/clients/${createdClientId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(createdClientId);
      expect(response.body.name).toBe('Get Test Company');
    });

    it('should return 404 when client not found', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/v1/clients/nonexistent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).get(
        `/api/v1/clients/${createdClientId}`
      );

      expect(response.status).toBe(401);
    });
  });

  describe('PATCH /clients/:id', () => {
    let createdClientId: string;

    beforeAll(async () => {
      const createDto = {
        type: 'BUSINESS',
        name: 'Patch Test Company',
        taxId: `${Math.floor(Math.random() * 99999999)}000190`,
        email: 'patch-test@company.com'
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto);

      createdClientId = response.body.id;
    });

    it('should update client with valid data and return 200', async () => {
      const updateDto = {
        name: 'Updated Company Name',
        email: 'updated@company.com'
      };

      const response = await request(app.getHttpServer())
        .patch(`/api/v1/clients/${createdClientId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(updateDto);

      expect(response.status).toBe(200);
      expect(response.body.name).toBe('Updated Company Name');
      expect(response.body.email).toBe('updated@company.com');
    });

    it('should return 404 when updating nonexistent client', async () => {
      const response = await request(app.getHttpServer())
        .patch('/api/v1/clients/nonexistent-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ name: 'Updated' });

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/api/v1/clients/${createdClientId}`)
        .send({ name: 'Unauthorized Update' });

      expect(response.status).toBe(401);
    });
  });

  describe('DELETE /clients/:id', () => {
    let createdClientId: string;

    beforeAll(async () => {
      const createDto = {
        type: 'BUSINESS',
        name: 'Delete Test Company',
        taxId: `${Math.floor(Math.random() * 99999999)}000190`,
        email: 'delete-test@company.com'
      };

      const response = await request(app.getHttpServer())
        .post('/api/v1/clients')
        .set('Authorization', `Bearer ${accessToken}`)
        .send(createDto);

      createdClientId = response.body.id;
    });

    it('should soft delete client and return 200', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/api/v1/clients/${createdClientId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(200);

      // Verify client is soft deleted
      const getResponse = await request(app.getHttpServer())
        .get(`/api/v1/clients/${createdClientId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(getResponse.status).toBe(404);
    });

    it('should return 404 when deleting nonexistent client', async () => {
      const response = await request(app.getHttpServer())
        .delete('/api/v1/clients/nonexistent-id')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(response.status).toBe(404);
    });

    it('should return 401 without authentication', async () => {
      const response = await request(app.getHttpServer()).delete(
        `/api/v1/clients/${createdClientId}`
      );

      expect(response.status).toBe(401);
    });
  });
});
