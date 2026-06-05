import type { ExecutionContext} from '@nestjs/common';
import { BadRequestException } from '@nestjs/common';
import type { TestingModule } from '@nestjs/testing';
import { Test } from '@nestjs/testing';

import { BusinessRulesService } from '../services/business-rules.service';

import { ContractActiveGuard } from './contract-active.guard';

describe('ContractActiveGuard', () => {
  let guard: ContractActiveGuard;
  let businessRules: BusinessRulesService;

  const mockBusinessRulesService = {
    validateContractActive: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContractActiveGuard,
        { provide: BusinessRulesService, useValue: mockBusinessRulesService },
      ],
    }).compile();

    guard = module.get<ContractActiveGuard>(ContractActiveGuard);
    businessRules = module.get<BusinessRulesService>(BusinessRulesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(guard).toBeDefined();
  });

  it('should allow when contract is active', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: { contractId: 'contract-123' },
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateContractActive.mockResolvedValue(
      undefined
    );

    const result = await guard.canActivate(mockExecutionContext);
    expect(result).toBe(true);
    expect(mockBusinessRulesService.validateContractActive).toHaveBeenCalledWith(
      'contract-123'
    );
  });

  it('should throw when contractId not provided', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: {},
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
      BadRequestException
    );
  });

  it('should throw when contract validation fails', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: { contractId: 'contract-123' },
          params: {},
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateContractActive.mockRejectedValue(
      new BadRequestException('Contract not active')
    );

    await expect(guard.canActivate(mockExecutionContext)).rejects.toThrow(
      BadRequestException
    );
  });

  it('should find contractId in params', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: {},
          params: { contractId: 'contract-456' },
          query: {},
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateContractActive.mockResolvedValue(
      undefined
    );

    const result = await guard.canActivate(mockExecutionContext);
    expect(result).toBe(true);
    expect(mockBusinessRulesService.validateContractActive).toHaveBeenCalledWith(
      'contract-456'
    );
  });

  it('should find contractId in query', async () => {
    const mockExecutionContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          body: {},
          params: {},
          query: { contractId: 'contract-789' },
        }),
      }),
    } as ExecutionContext;

    mockBusinessRulesService.validateContractActive.mockResolvedValue(
      undefined
    );

    const result = await guard.canActivate(mockExecutionContext);
    expect(result).toBe(true);
    expect(mockBusinessRulesService.validateContractActive).toHaveBeenCalledWith(
      'contract-789'
    );
  });
});
