import { Test } from '@nestjs/testing';

import { BusinessRulesService } from '../../../../common/services/business-rules.service';
import { createGuardedControllerTestProviders } from '../../../../test/guarded-controller-test-providers';
import { ContractServicesService } from '../../application/services/contract-services.service';
import { ContractsService } from '../../application/services/contracts.service';

import { ContractsController } from './contracts.controller';

describe('ContractsController', () => {
  let controller: ContractsController;

  const contractsServiceMock = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    updateStatus: jest.fn()
  };

  const contractServicesServiceMock = {
    findByContract: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn()
  };

  const businessRulesMock = {
    validateContractHasServices: jest.fn()
  };
  const { providers } = createGuardedControllerTestProviders();

  beforeEach(async () => {
    jest.clearAllMocks();

    const module = await Test.createTestingModule({
      controllers: [ContractsController],
      providers: [
        { provide: ContractsService, useValue: contractsServiceMock },
        { provide: ContractServicesService, useValue: contractServicesServiceMock },
        { provide: BusinessRulesService, useValue: businessRulesMock },
        ...providers
      ]
    }).compile();

    controller = module.get(ContractsController);
  });

  it('deve ativar contrato validando servicos', async () => {
    contractsServiceMock.findOne.mockResolvedValue({ status: 'DRAFT' });
    contractsServiceMock.updateStatus.mockResolvedValue({ status: 'ACTIVE' });

    const result = await controller.activate('contract-1');

    expect(businessRulesMock.validateContractHasServices).toHaveBeenCalledWith('contract-1');
    expect(contractsServiceMock.updateStatus).toHaveBeenCalledWith('contract-1', 'ACTIVE');
    expect(result.status).toBe('ACTIVE');
  });

  it('deve listar servicos do contrato', async () => {
    contractServicesServiceMock.findByContract.mockResolvedValue([]);

    const result = await controller.getServices('contract-1');

    expect(contractServicesServiceMock.findByContract).toHaveBeenCalledWith('contract-1');
    expect(result).toEqual([]);
  });
});
