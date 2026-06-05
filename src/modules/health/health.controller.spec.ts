import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';

import { PrismaService } from '../../infrastructure/prisma/prisma.service';

import { HealthController } from './health.controller';

describe('HealthController', () => {
  it('should return ok status when database is available', async () => {
    const prismaMock = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }])
    };

    const configMock = {
      get: jest.fn((key: string) => {
        if (key === 'NODE_ENV') return 'test';
        if (key === 'APP_VERSION') return '1.2.3';
        return undefined;
      })
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock }
      ]
    }).compile();

    const controller = moduleRef.get(HealthController);
    const result = await controller.getHealth();

    expect(result.status).toBe('ok');
    expect(new Date(result.timestamp).toString()).not.toBe('Invalid Date');
    expect(result.environment).toBe('test');
    expect(result.version).toBe('1.2.3');
    expect(result.checks.database).toBe('up');
  });

  it('should return degraded status when database query fails', async () => {
    const prismaMock = {
      $queryRaw: jest.fn().mockRejectedValue(new Error('database unavailable'))
    };

    const configMock = {
      get: jest.fn((key: string) => {
        if (key === 'NODE_ENV') return 'production';
        if (key === 'APP_VERSION') return '2.0.0';
        return undefined;
      })
    };

    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [
        { provide: PrismaService, useValue: prismaMock },
        { provide: ConfigService, useValue: configMock }
      ]
    }).compile();

    const controller = moduleRef.get(HealthController);
    const result = await controller.getHealth();

    expect(result.status).toBe('degraded');
    expect(result.checks.database).toBe('down');
  });
});
