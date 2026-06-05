import type { ExecutionContext} from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';

import { BusinessRulesService } from '../services/business-rules.service';

import { DriverAvailableGuard } from './driver-available.guard';

describe('DriverAvailableGuard', () => {
  let guard: DriverAvailableGuard;
  let businessRules: BusinessRulesService;

  const mockBusinessRulesService = {
    validateDriverAvailable: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DriverAvailableGuard,
        { provide: BusinessRulesService, useValue: mockBusinessRulesService },
      ],
    }).compile();

    guard = module.get<DriverAvailableGuard>(DriverAvailableGuard);
    businessRules = module.get<BusinessRulesService>(BusinessRulesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow when driver is available', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: { driverId: 'driver-123' },
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateDriverAvailable.mockResolvedValue(
      undefined
    );

    const result = await guard.canActivate(mockExecutionContext);
    expect(result).toBe(true);
    expect(mockBusinessRulesService.validateDriverAvailable).toHaveBeenCalledWith(
      'driver-123'
    );
  });

  it('should allow when driverId not provided (optional)', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: {},
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    const result = await guard.canActivate(mockExecutionContext);
    expect(result).toBe(true);
    expect(mockBusinessRulesService.validateDriverAvailable).not.toHaveBeenCalled();
  });

  it('should throw when driver validation fails', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: { driverId: 'driver-123' },
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateDriverAvailable.mockRejectedValue(
      new BadRequestException('Driver CNH expired')
    );

    await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
      BadRequestException
    );
  });
});
