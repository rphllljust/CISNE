import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import * as request from 'supertest';

jest.setTimeout(180000);

describe('Audit trail endpoints (e2e)', () => {
  let app: INestApplication;
  let adminToken = '';

  beforeAll(async () => {
    process.env.NODE_ENV = 'development';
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

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@oms.local',
        password: 'Admin@123'
      })
      .expect(200);

    adminToken = String(loginResponse.body.accessToken ?? '');
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  it('lists, summarizes and exports audit logs', async () => {
    const authHeader = `Bearer ${adminToken}`;

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/audit-logs?page=1&limit=5')
      .set('Authorization', authHeader)
      .expect(200);

    expect(listResponse.body.items).toBeInstanceOf(Array);
    expect(listResponse.body.meta).toMatchObject({
      page: 1,
      limit: 5
    });

    const summaryResponse = await request(app.getHttpServer())
      .get('/api/v1/audit-logs/summary')
      .set('Authorization', authHeader)
      .expect(200);

    expect(summaryResponse.body).toMatchObject({
      total: expect.any(Number),
      uniqueActors: expect.any(Number),
      last24Hours: expect.any(Number)
    });

    const exportResponse = await request(app.getHttpServer())
      .get('/api/v1/audit-logs/export.csv')
      .set('Authorization', authHeader)
      .expect(200);

    expect(String(exportResponse.headers['content-type'])).toContain('text/csv');
    expect(String(exportResponse.text)).toContain('createdAt');
  });
});
