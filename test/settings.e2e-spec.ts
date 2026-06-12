import type { INestApplication } from '@nestjs/common';
import { ValidationPipe } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import * as request from 'supertest';

import { PrismaService } from '../src/infrastructure/prisma/prisma.service';

process.env.NODE_ENV = 'development';
process.env.TEST_MODE = 'true';
process.env.CORS_ORIGIN = 'http://localhost:5173';
process.env.DATABASE_URL = 'postgresql://oms:oms@localhost:5432/oms_test?schema=public';
process.env.JWT_ACCESS_SECRET = 'xQ7!zP9#Lm4$Vb8@Rk2%Nw6^Tc1&Hd5*';
process.env.JWT_REFRESH_SECRET = 'bR9!kT3$Vz7@Pn4%Xs8^Lm2&Qh6#Cd1!';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.JWT_REFRESH_EXPIRES_IN = '7d';

jest.setTimeout(90000);

async function login(app: INestApplication, email: string, password: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(200);

  return String(response.body.accessToken);
}

describe('Settings (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken = '';
  let managerToken = '';
  const adminEmail = `settings-admin-${Date.now()}@oms.local`;
  const managerEmail = `settings-manager-${Date.now()}@oms.local`;
  const adminPassword = 'Admin@Teste123';
  const managerPassword = 'Manager@Teste123';

  beforeAll(async () => {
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

    const [superAdminRole, operationsManagerRole] = await Promise.all([
      prisma.role.upsert({
        where: { name: 'SUPER_ADMIN' },
        update: { description: 'Administrador de teste' },
        create: {
          name: 'SUPER_ADMIN',
          description: 'Administrador de teste',
          isSystem: true
        }
      }),
      prisma.role.upsert({
        where: { name: 'OPERATIONS_MANAGER' },
        update: { description: 'Gestor operacional de teste' },
        create: {
          name: 'OPERATIONS_MANAGER',
          description: 'Gestor operacional de teste',
          isSystem: true
        }
      })
    ]);

    const [adminHash, managerHash] = await Promise.all([
      bcrypt.hash(adminPassword, 10),
      bcrypt.hash(managerPassword, 10)
    ]);

    const [adminUser, managerUser] = await Promise.all([
      prisma.user.upsert({
        where: { email: adminEmail },
        update: {
          fullName: 'Settings Admin',
          passwordHash: adminHash,
          status: 'ACTIVE',
          mustChangePassword: false
        },
        create: {
          email: adminEmail,
          fullName: 'Settings Admin',
          passwordHash: adminHash,
          status: 'ACTIVE',
          mustChangePassword: false
        }
      }),
      prisma.user.upsert({
        where: { email: managerEmail },
        update: {
          fullName: 'Settings Manager',
          passwordHash: managerHash,
          status: 'ACTIVE',
          mustChangePassword: false
        },
        create: {
          email: managerEmail,
          fullName: 'Settings Manager',
          passwordHash: managerHash,
          status: 'ACTIVE',
          mustChangePassword: false
        }
      })
    ]);

    await Promise.all([
      prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: adminUser.id,
            roleId: superAdminRole.id
          }
        },
        update: {},
        create: {
          userId: adminUser.id,
          roleId: superAdminRole.id
        }
      }),
      prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: managerUser.id,
            roleId: operationsManagerRole.id
          }
        },
        update: {},
        create: {
          userId: managerUser.id,
          roleId: operationsManagerRole.id
        }
      })
    ]);

    adminToken = await login(app, adminEmail, adminPassword);
    managerToken = await login(app, managerEmail, managerPassword);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
    if (app) {
      await app.close();
    }
  });

  it('rejeita acesso sem token', async () => {
    await request(app.getHttpServer()).get('/api/v1/settings').expect(401);
  });

  it('permite leitura das configuracoes para super admin', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(response.body).toHaveProperty('company');
    expect(response.body).toHaveProperty('platformSettings');
    expect(Array.isArray(response.body.integrations)).toBe(true);
  });

  it('bloqueia alteracao critica sem motivo', async () => {
    await request(app.getHttpServer())
      .put('/api/v1/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        platformSettings: [
          {
            section: 'general',
            key: 'platformName',
            value: 'Plataforma Ajustada'
          }
        ]
      })
      .expect(400);
  });

  it('persiste alteracao valida de configuracao da empresa', async () => {
    const uniqueLabel = `Empresa E2E ${Date.now()}`;
    const response = await request(app.getHttpServer())
      .put('/api/v1/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        reason: 'Ajuste de identidade visual',
        company: {
          legalName: uniqueLabel
        }
      })
      .expect(200);

    expect(response.body.company.legalName).toBe(uniqueLabel);

    const persisted = await prisma.companySetting.findFirst({
      where: { key: 'primary' }
    });

    expect(persisted?.legalName).toBe(uniqueLabel);
  });

  it('cria tipos e dados de referencia com persistencia real', async () => {
    const suffix = Date.now().toString();
    const typeResponse = await request(app.getHttpServer())
      .post('/api/v1/settings/reference-data-types')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: `Status de veículos ${suffix}`,
        code: `status-veiculos-${suffix}`,
        module: 'Veiculos'
      })
      .expect(201);

    const referenceTypeCode = String(typeResponse.body.code);
    expect(typeResponse.body).toHaveProperty('id');

    const referenceResponse = await request(app.getHttpServer())
      .post('/api/v1/settings/reference-data')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        typeCode: referenceTypeCode,
        name: `Disponivel ${suffix}`,
        code: `disponivel-${suffix}`,
        module: 'Veiculos',
        displayOrder: 1
      })
      .expect(201);

    expect(referenceResponse.body).toHaveProperty('id');

    const listResponse = await request(app.getHttpServer())
      .get(`/api/v1/settings/reference-data?typeCode=${referenceTypeCode}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(listResponse.body.items.some((item: any) => item.code === `disponivel-${suffix}`)).toBe(true);
  });

  it('nega acesso administrativo para gestor operacional em rotas restritas', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/settings/access-control')
      .set('Authorization', `Bearer ${managerToken}`)
      .expect(403);
  });

  it('mascara credenciais e testa integracao local sem acesso externo', async () => {
    const integrationsResponse = await request(app.getHttpServer())
      .get('/api/v1/settings/integrations')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const integrationId = String(integrationsResponse.body[0].id);

    expect(integrationsResponse.body[0].credentials).toBeNull();
    expect([null, '********']).toContain(integrationsResponse.body[0].credentialsMasked);

    const updateResponse = await request(app.getHttpServer())
      .patch(`/api/v1/settings/integrations/${integrationId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        endpointUrl: 'https://example.invalid/settings-health',
        credentials: {
          clientId: 'abc',
          clientSecret: 'def'
        }
      })
      .expect(200);

    expect(updateResponse.body).toEqual(
      expect.objectContaining({
        credentials: null,
        credentialsMasked: '********'
      })
    );

    const testResponse = await request(app.getHttpServer())
      .post(`/api/v1/settings/integrations/${integrationId}/test`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(201);

    expect(testResponse.body).toEqual(
      expect.objectContaining({
        status: 'ERRO'
      })
    );
  });
});
