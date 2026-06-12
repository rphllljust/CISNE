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

describe('Critical Modules (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let adminToken = '';
  let adminUserId = '';

  const unique = Date.now().toString();
  const adminEmail = `critical-admin-${unique}@oms.local`;
  const adminPassword = 'Admin@Teste123';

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

    const adminRole = await prisma.role.upsert({
      where: { name: 'ADMIN' },
      update: { description: 'Admin de teste' },
      create: {
        name: 'ADMIN',
        description: 'Admin de teste',
        isSystem: false
      }
    });

    const adminHash = await bcrypt.hash(adminPassword, 10);
    const adminUser = await prisma.user.upsert({
      where: { email: adminEmail },
      update: {
        fullName: 'Critical Admin',
        passwordHash: adminHash,
        status: 'ACTIVE',
        mustChangePassword: false
      },
      create: {
        email: adminEmail,
        fullName: 'Critical Admin',
        passwordHash: adminHash,
        status: 'ACTIVE',
        mustChangePassword: false
      }
    });
    adminUserId = adminUser.id;

    await prisma.userRole.upsert({
      where: {
        userId_roleId: {
          userId: adminUser.id,
          roleId: adminRole.id
        }
      },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: adminRole.id
      }
    });

    const loginResponse = await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({
        email: adminEmail,
        password: adminPassword
      })
      .expect(200);

    adminToken = String(loginResponse.body.accessToken);
  });

  afterAll(async () => {
    if (prisma) {
      await prisma.$disconnect();
    }
    if (app) {
      await app.close();
    }
  });

  it('rejeita acesso sem token em vehicles', async () => {
    await request(app.getHttpServer()).get('/api/v1/vehicles').expect(401);
  });

  it('cria, lista e remove um veiculo', async () => {
    const plate = `E2E${unique.slice(-4)}`;

    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/vehicles')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        placa: plate,
        chassi: `9BWZZZ377VT${unique.slice(-6)}`,
        motor: 'MOTOR-1',
        cor: 'Branco',
        anoFabricacao: 2024,
        anoModelo: 2024,
        km: 1000
      })
      .expect(201);

    expect(createResponse.body.status).toBe('DISPONIVEL');

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/vehicles?status=DISPONIVEL')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(listResponse.body.some((item: any) => item.placa === plate)).toBe(true);

    await request(app.getHttpServer())
      .delete(`/api/v1/vehicles/${createResponse.body.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(204);
  });

  it('cria e lista motorista disponivel', async () => {
    const cpf = `98765432${unique.slice(-3)}`;
    const cnh = `76543210${unique.slice(-3)}`;

    const createResponse = await request(app.getHttpServer())
      .post('/api/v1/drivers')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        nome: 'Motorista E2E',
        email: `driver-${unique}@oms.local`,
        telefone: '65999990000',
        cpf,
        cnh,
        cnhVencimentoEm: '2030-12-31',
        categoriaCnh: 'B',
        dataContratacao: '2024-01-01',
        endereco: 'Rua Teste',
        observacoes: 'Criado no e2e'
      })
      .expect(201);

    expect(createResponse.body.status).toBe('DISPONIVEL');

    const listResponse = await request(app.getHttpServer())
      .get('/api/v1/drivers/available')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(listResponse.body.some((item: any) => item.cpf === cpf)).toBe(true);
  });

  it('registra custo e calcula total por veiculo', async () => {
    const vehicle = await prisma.vehicle.create({
      data: {
        placa: `CST${unique.slice(-4)}`,
        status: 'DISPONIVEL',
        ativo: true
      }
    });

    await request(app.getHttpServer())
      .post('/api/v1/costs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        vehicleId: vehicle.id,
        tipo: 'MANUTENCAO',
        descricao: 'Troca de filtros',
        valor: 150
      })
      .expect(201);

    const report = await request(app.getHttpServer())
      .get(`/api/v1/costs/report/by-vehicle/${vehicle.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(report.body.total).toBe(150);
  });

  it('cria contrato, adiciona servico e ativa o contrato', async () => {
    const client = await prisma.client.create({
      data: {
        type: 'BUSINESS',
        name: `Cliente Contrato ${unique}`,
        legalName: `Cliente Contrato ${unique} LTDA`,
        taxId: `9911223344${unique.slice(-4)}`,
        email: `client-${unique}@oms.local`,
        active: true
      }
    });

    const category = await prisma.serviceCategory.create({
      data: {
        code: `cat-${unique}`,
        name: `Categoria ${unique}`
      }
    });

    const serviceType = await prisma.serviceType.create({
      data: {
        categoryId: category.id,
        code: `service-${unique}`,
        name: `Servico ${unique}`,
        estimatedDurationMinutes: 60
      }
    });

    const contractResponse = await request(app.getHttpServer())
      .post('/api/v1/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        clientId: client.id,
        code: `CTR-${unique}`,
        title: 'Contrato E2E',
        startDate: '2024-01-01',
        monthlyValue: 1000
      })
      .expect(201);

    const contractId = String(contractResponse.body.id);

    await request(app.getHttpServer())
      .post(`/api/v1/contracts/${contractId}/services`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        serviceTypeId: serviceType.id,
        precoCobrado: 200,
        unidade: 'HORA',
        quantidade: 2
      })
      .expect(201);

    const activateResponse = await request(app.getHttpServer())
      .post(`/api/v1/contracts/${contractId}/activate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(activateResponse.body.status).toBe('ACTIVE');

    const servicesResponse = await request(app.getHttpServer())
      .get(`/api/v1/contracts/${contractId}/services`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(servicesResponse.body.length).toBeGreaterThan(0);

    const serviceOrder = await prisma.serviceOrder.create({
      data: {
        clientId: client.id,
        serviceTypeId: serviceType.id,
        contractId,
        title: 'OS de Medicao E2E',
        description: 'Fluxo de medicao e glosa',
        status: 'COMPLETED',
        completedAt: new Date('2024-02-10'),
        createdById: adminUserId,
        estimatedValue: 1000
      }
    });

    const measurementResponse = await request(app.getHttpServer())
      .post(`/api/v1/measurements?contractId=${contractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        dataInicio: '2024-02-01',
        dataFim: '2024-02-28',
        observacoes: 'Medicao E2E'
      })
      .expect(201);

    expect(measurementResponse.body.status).toBe('EM_PREPARACAO');

    const measurementId = String(measurementResponse.body.id);

    await request(app.getHttpServer())
      .post(`/api/v1/measurements/${measurementId}/send`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    const approvePartialResponse = await request(app.getHttpServer())
      .post(`/api/v1/measurements/${measurementId}/approve-partial`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        valorAprovado: 900,
        motivoRejeicao: 'Glosa parcial automatica'
      })
      .expect(200);

    expect(approvePartialResponse.body.status).toBe('APROVADA_PARCIALMENTE');

    const glossResponse = await request(app.getHttpServer())
      .get(`/api/v1/gloss?measurementId=${measurementId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    expect(glossResponse.body.some((item: any) => item.measurementId === measurementId)).toBe(true);
    expect(serviceOrder.id).toBeTruthy();
  });
});
