import { Test, type TestingModule } from '@nestjs/testing';

export async function createControllerTestModule(options: Parameters<typeof Test.createTestingModule>[0]): Promise<TestingModule> {
  return Test.createTestingModule(options).compile();
}
