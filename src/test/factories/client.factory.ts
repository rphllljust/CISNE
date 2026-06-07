import { ClientType } from '@prisma/client';

interface ClientFactoryOptions {
  id?: string;
  type?: ClientType;
  name?: string;
  legalName?: string;
  taxId?: string;
  email?: string;
  phone?: string;
  mobile?: string;
  contactName?: string;
  notes?: string;
  active?: boolean;
}

export function makeClient(overrides?: ClientFactoryOptions) {
  const randomId = Math.random().toString(36).substring(7);
  return {
    id: `client-${randomId}`,
    type: ClientType.BUSINESS,
    name: 'Test Company',
    legalName: 'Test Company LTDA',
    taxId: `${Math.floor(Math.random() * 9000) + 1000}${Math.floor(Math.random() * 9000) + 1000}000190`,
    email: 'contact@testcompany.com',
    phone: '1133334444',
    mobile: '11999998888',
    contactName: 'John Doe',
    notes: 'Test client',
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
    ...overrides
  };
}

export function makeIndividualClient(overrides?: ClientFactoryOptions) {
  return makeClient({
    type: ClientType.INDIVIDUAL,
    name: 'João Silva',
    legalName: undefined,
    contactName: 'João Silva',
    ...overrides
  });
}
