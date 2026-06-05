import type { ExecutionContext} from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';

import { BusinessRulesService } from '../services/business-rules.service';

import { VehicleAvailableGuard } from './vehicle-available.guard';

describe('VehicleAvailableGuard', () => {
  let guard: VehicleAvailableGuard;
  let businessRules: BusinessRulesService;

  const mockBusinessRulesService = {
    validateVehicleAvailable: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VehicleAvailableGuard,
        { provide: BusinessRulesService, useValue: mockBusinessRulesService },
      ],
    }).compile();

    guard = module.get<VehicleAvailableGuard>(VehicleAvailableGuard);
    businessRules = module.get<BusinessRulesService>(BusinessRulesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow when vehicle is available', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: { vehicleId: 'vehicle-123' },
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateVehicleAvailable.mockResolvedValue(
      undefined
    );

    const result = await guard.canActivate(mockExecutionContext);
    expect(result).toBe(true);
    expect(
      mockBusinessRulesService.validateVehicleAvailable
    ).toHaveBeenCalledWith('vehicle-123');
  });

  it('should allow when vehicleId not provided (optional)', async () => {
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
    expect(mockBusinessRulesService.validateVehicleAvailable).not.toHaveBeenCalled();
  });

  it('should throw when vehicle validation fails', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: { vehicleId: 'vehicle-123' },
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateVehicleAvailable.mockRejectedValue(
      new BadRequestException('Vehicle in maintenance')
    );

    await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
      BadRequestException
    );
  });
});
