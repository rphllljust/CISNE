import { Test, type TestingModule } from '@nestjs/testing';

export function createRepositoryPrismaMock() {
  return {
    $transaction: jest.fn()
  } as any;
}

export async function createRepositoryTestModule(options: Parameters<typeof Test.createTestingModule>[0]): Promise<TestingModule> {
  return Test.createTestingModule(options).compile();
}
