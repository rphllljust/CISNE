# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

**OMS (Operations Management System)** is a monorepo with a NestJS backend API and a React frontend. It's a comprehensive operations management platform for service orders, clients, contracts, billing, and team management.

- **Backend**: NestJS 11 + TypeScript + Prisma + PostgreSQL
- **Frontend**: React 19 + TypeScript + Vite + React Query (Tanstack)
- **Testing**: Jest (backend), Vitest (frontend)
- **Architecture**: Clean architecture with separation by domain layers (presentation, application, domain, infrastructure)

## Key Commands

### Backend

```bash
# Development
npm run start:dev              # Run API with hot reload on port 3000
npm run build                  # Build production bundle
npm run start:prod             # Run built API

# Testing
npm run test                   # Run all unit tests (Jest)
npm run test:watch             # Watch mode for tests
npm run test:cov               # Coverage report
npm run test:e2e               # Run E2E tests (test/\*.e2e-spec.ts)

# Code quality
npm run lint                   # ESLint with auto-fix
npm run format                 # Prettier auto-format

# Database (Prisma)
npm run prisma:generate        # Generate Prisma client
npm run prisma:migrate         # Run pending migrations (creates DB schema)
npm run prisma:deploy          # Deploy migrations in production
npm run prisma:seed            # Seed initial data

# Utilities
npm run admin:create           # Create admin user via script
npm run demo:full-flow         # Run full system demo
```

### Frontend

```bash
# From frontend/ directory:
npm run dev                    # Dev server on port 5173 (proxies /api to backend)
npm run build                  # Build production bundle to dist/
npm run preview                # Preview built app
npm run typecheck              # Check TypeScript without emitting

# Testing
npm run test                   # Run all tests (Vitest) with coverage
npm run test:watch             # Watch mode
npm run lint                   # ESLint
npm run lint:fix               # ESLint with auto-fix
npm run format                 # Prettier
```

## Architecture: Backend

### Layered Structure

Every domain module follows this pattern:

```
modules/{domain}/
├── presentation/
│   └── controllers/           # HTTP endpoints, request validation
├── application/
│   ├── services/              # Business logic, orchestration
│   ├── dto/                   # Input/output contracts (class-validator)
│   └── use-cases/             # Complex workflows (optional)
├── domain/
│   ├── services/              # Domain policies, pure business rules
│   ├── interfaces/            # Domain contracts
│   └── repositories/          # Repository interfaces
└── infrastructure/
    └── repositories/          # Prisma implementations
```

**Key principle**: Controllers call services, services implement use-cases or call domain services. Domain services are pure and testable. Repositories are abstractions over Prisma queries.

### Global Infrastructure

- **Prisma Service** (`infrastructure/prisma/`): Single client instance, dependency-injected app-wide
- **ConfigService** (NestJS): Environment variables via `.env`, validated at startup via `config/env.validation.ts`
- **Guards** (`common/guards/`):
  - `jwt-auth.guard.ts`: Validates JWT, skips public routes via `@Public()` decorator
  - `roles.guard.ts`: Enforces RBAC using `@Roles(...)` decorator
  - `auth-throttler.guard.ts`: Rate limiting on auth endpoints
  - `contract-active.guard.ts`, `vehicle-available.guard.ts`, etc.: Custom business rules
- **Interceptors** (`common/interceptors/`): Request logging via `nestjs-pino`
- **Filters** (`common/filters/`): Global exception handling (format + logging)
- **Decorators** (`common/decorators/`): `@Roles`, `@Public`, etc.

### Key Patterns

**RBAC**: Roles + Permissions model. Users get roles; roles have permissions. Check with `@Roles('ADMIN')` on controller methods.

**Status Transitions**: ServiceOrder uses `ServiceOrderStatusPolicy` (domain service) to validate state changes. Transitions are immutable: every change → `ServiceOrderStatusHistory` record.

**Soft Deletes**: Entities like `User`, `Client` have `deletedAt`. Always filter `WHERE deletedAt IS NULL` in queries (Prisma doesn't auto-filter; do it in repository).

**Audit Trail**: `AuditLog` + `LoginHistory` for compliance. Manually recorded in services via `AuditService`.

## Architecture: Frontend

### Feature-Based Structure

```
src/
├── app/                    # App setup, router, providers
├── entities/               # Domain models, DTO types, status maps
├── features/               # Feature modules (auth, clients, service-orders, etc.)
│   └── {feature}/
│       ├── ui/             # Feature-specific components
│       ├── hooks/          # React Query hooks (useQuery, useMutation)
│       └── ...
├── shared/                 # Global components (button, input, modal)
├── lib/                    # Utilities (API client, formatters, validators)
└── test/                   # Setup files for Vitest
```

**Key principle**: React Query handles all server state. State inside feature hooks. Global state (auth) in Zustand store (`app/providers`). Components are dumb; hooks fetch data.

### React Query Conventions

- Hooks in `features/{feature}/hooks/` or `lib/hooks/`
- Query keys: `['service-orders', id]` for `getServiceOrder(id)`
- Mutations: `useMutation(updateServiceOrder, { onSuccess: () => queryClient.invalidate... })`
- Prefetching in route loaders (Vite: use `beforeRouteEnter` hook or fetch in parent)

### API Client

- `lib/api.ts` or `lib/client.ts`: Axios instance with interceptors (token injection, error handling)
- All backend URLs use `/api` prefix (Vite dev server proxies `/api` → backend)
- No hardcoded domains in frontend; use env vars `VITE_API_URL` if needed

## Database Schema (Key Entities)

See `prisma/schema.prisma` for full schema (1500+ lines). Key tables:

**Users & Auth**:
- `User`: email (unique), passwordHash, status (ACTIVE/INACTIVE), roles
- `UserRole`, `Role`, `Permission`, `RolePermission`: RBAC
- `RefreshToken`, `PasswordResetToken`, `LoginHistory`: Auth workflows

**Clients & Contracts**:
- `Client`: type (INDIVIDUAL/BUSINESS), taxId (unique), soft-delete
- `Address`: Multi-address per client
- `Contract`: code (unique), status, billing frequency, monthly value
- `ClientUnit`: Client's operational units (e.g., warehouses)

**Service Orders** (main workflow):
- `ServiceOrder`: orderNumber (unique auto-increment), status enum, priority, SLA tracking
- `ServiceOrderStatusHistory`: Immutable transition log (every status change)
- `ServiceOrderChecklistItem`: Dynamic checklist with evidence (attachments)
- `Schedule`: Technician scheduling, check-in/out times
- `Comment`, `Attachment`: Collaboration

**Operations**:
- `Team`, `TeamMember`: Team structure
- `Vehicle`, `Driver`, `Cost`: Fleet/driver management (Phase 1)
- `Measurement`, `MeasurementItem`: Monthly billing measurement
- `Invoice`, `Nfse`: Billing & fiscal integration

**Reliability** (MTBF/MTTR tracking):
- `FailureHistory`: Asset failures, RCA, parts waiting
- `Asset`, `AssetMaintenance`: Preventive/corrective maintenance

## Testing Strategy

### Unit Tests (Jest)

Located: `src/**/*.spec.ts`

**Pattern**:
```typescript
describe('ServiceOrdersService', () => {
  it('should create a service order with valid data', async () => {
    // arrange
    const mockRepository = {};
    const service = new ServiceOrdersService(mockRepository, ...);
    
    // act
    const result = await service.create(dto);
    
    // assert
    expect(result.orderNumber).toBeDefined();
  });
});
```

**Coverage targets**:
- Services: 70%+ (business logic)
- Controllers: 50%+ (routing + validation)
- Domain services: 80%+ (core rules)
- Repositories: 40% (direct DB; prefer E2E)
- Guards/decorators: 60%+

**Mocking**:
- Use `jest.mock()` for Prisma (not recommended) or inject mock repositories
- Factory functions for test data (see `src/test/factories/` or create if needed)
- Avoid DB hits in unit tests

### E2E Tests (Jest + Supertest)

Located: `test/**/*.e2e-spec.ts`

**Config**: `test/jest-e2e.json` sets `testRegex: ".e2e-spec.ts$"` and real DB via `.env.test`

**Pattern**:
```typescript
describe('ServiceOrders (e2e)', () => {
  it('POST /service-orders should create and return 201', async () => {
    const response = await request(app.getHttpServer())
      .post('/service-orders')
      .set('Authorization', `Bearer ${token}`)
      .send(validDto);
    
    expect(response.status).toBe(201);
    expect(response.body.orderNumber).toBeDefined();
  });
});
```

**Run**:
```bash
npm run test:e2e
npm run test:e2e -- --testNamePattern="health"  # single suite
```

**Important**:
- E2E tests hit a real DB (`.env.test` points to test PostgreSQL)
- Seed test data at test start; clean up after
- Auth: Get token via POST /auth/login in beforeAll()
- Don't test Prisma; test HTTP contract

### Frontend Tests (Vitest + Testing Library)

Located: `frontend/src/**/*.test.ts(x)`

**Setup**: `frontend/src/test/setup.ts` initializes Testing Library, JSDOM, MSW (mock server)

**Pattern**:
```typescript
import { render, screen, userEvent } from '@testing-library/react';
import { ServiceOrderForm } from './service-order-form';

describe('ServiceOrderForm', () => {
  it('should submit form with valid data', async () => {
    const user = userEvent.setup();
    render(<ServiceOrderForm onSubmit={vi.fn()} />);
    
    await user.type(screen.getByLabelText(/title/i), 'New Order');
    await user.click(screen.getByRole('button', { name: /submit/i }));
    
    expect(vi.fn()).toHaveBeenCalledWith(...);
  });
});
```

**API Mocking**:
- Use MSW (Mock Service Worker) via `test/setup.ts`
- Define handlers in test file or `test/handlers.ts`
- No actual API calls in tests

**Run**:
```bash
cd frontend
npm run test                 # all tests + coverage
npm run test:watch           # watch mode
npm run test -- --ui         # UI dashboard
```

## Common Tasks

### Adding a New Feature Module

1. **Create folder**: `src/modules/{feature}/` with layers above
2. **Module file**: `src/modules/{feature}/{feature}.module.ts` (imports NestModule, registers controller + service + repository)
3. **Import in AppModule**: Add to `app.module.ts` imports array
4. **Create tests**: `{service,controller}.spec.ts` + optional `{feature}.e2e-spec.ts`

### Adding a Database Migration

1. **Schema change**: Edit `prisma/schema.prisma`
2. **Generate migration**: `npm run prisma:migrate -- --name my_change`
3. **Review SQL**: Check `prisma/migrations/{timestamp}_my_change/migration.sql`
4. **Apply locally**: `npm run prisma:migrate` (already applied in dev)
5. **Commit both**: `schema.prisma` + migration folder

### Fixing a Failing Test

1. **Check output**: Jest shows which assertion failed
2. **Mock data**: If DB-related, verify mock or use `.env.test` DB
3. **Async issues**: Ensure `async/await` and Promise handling
4. **Type errors**: Full TypeScript errors in CI; check `npm run build` locally
5. **Worker leaks**: If test hangs, add `--detectOpenHandles` to jest command

### Updating Dependencies

1. **Lock file**: `npm install` (updates package-lock.json)
2. **Type definitions**: Ensure `@types/` packages match versions
3. **Tests**: Run full suite: `npm run test && npm run test:e2e`
4. **Build**: `npm run build` (catches breaking changes early)
5. **Frontend**: Same process in `frontend/` dir

## Environment & Configuration

### Backend (.env)

```
NODE_ENV=development                          # or production
PORT=3000
DATABASE_URL=postgresql://user:pass@localhost:5432/oms_dev
JWT_SECRET=your-secret-key-here
JWT_EXPIRATION=15m
JWT_REFRESH_SECRET=your-refresh-secret
JWT_REFRESH_EXPIRATION=7d
CORS_ORIGIN=http://localhost:5173              # comma-separated
TRUST_PROXY=true                              # if behind proxy
API_PREFIX=api/v1
SWAGGER_PATH=docs
LOG_LEVEL=info                                # info, debug, warn, error
SEED_ADMIN_PASSWORD=***                       # for seed script
```

**Validation**: Startup fails if required vars missing (check `config/env.validation.ts`)

### Frontend (.env)

```
VITE_API_URL=http://localhost:3000            # optional; else use relative /api
VITE_PROXY_TARGET=http://localhost:3000       # Dev server proxy target
```

### Test Databases

- **Backend unit tests**: No DB (mocked)
- **Backend E2E tests**: Use `.env.test` (separate PostgreSQL instance or test container)
- **Frontend tests**: JSDOM (no real DB)

## Security Considerations

**Auth Flow**:
1. POST `/auth/login` → JWT access token + refresh token (HTTP-only cookie or localStorage)
2. Bearer token in `Authorization: Bearer <token>` header
3. JwtAuthGuard validates signature + expiration
4. @Roles decorator checks against `user.permissions` from JWT

**Token Refresh**:
- Access token: 15 minutes (in JWT payload)
- Refresh token: 7 days, rotated on use
- Old refresh tokens are revoked (RefreshToken.revokedAt)

**Password**:
- Bcrypt hashing (10 rounds)
- Forgotten password: Temporary token, 1-use, 15-min expiration
- Reset: New token needed each attempt

**Audit**:
- All state changes logged to `AuditLog`
- Login attempts (success/fail) in `LoginHistory`
- No sensitive data in logs; use redaction in interceptors

**Guards**:
- `JwtAuthGuard` on all routes by default (exception: `@Public()` on health/login)
- `RolesGuard` enforces `@Roles(...)` per route
- `ContractActiveGuard` checks business rules (contract status)

## CI/CD & Deployment

**Build**:
```bash
npm run lint              # ESLint (must pass)
npm run build             # NestJS build → dist/
npm run test              # Jest (must pass)
npm run test:e2e          # E2E tests
npm run test:cov          # Coverage report
```

**Docker**:
- `Dockerfile`: Multi-stage, Node 22, runs `npm run start:prod`
- `docker-compose.yml`: PostgreSQL + API services
- Migrations run at startup via entrypoint script (if configured)

**Deployment targets**:
- Development: Local, `.env.example`
- Staging: Homologacao (hmg.seudominio.com)
- Production: Railway, Render, AWS, etc.

## Troubleshooting

**Tests timeout (>30s)**:
- Check for unclosed DB connections or timers
- Use `jest --detectOpenHandles` to find leaks
- Ensure `teardown` in E2E tests closes app

**Import path errors**:
- Backend alias: `@/` in `tsconfig.json` points to `src/`
- Frontend alias: `@/` in vite.config.ts points to `frontend/src/`

**Database connection fails**:
- Check `DATABASE_URL` in `.env`
- Ensure PostgreSQL is running: `docker ps | grep postgres`
- Test password: `psql -U user -h localhost`

**CORS errors in dev**:
- Check `CORS_ORIGIN` includes frontend URL (default: localhost:5173)
- Frontend Vite proxy for `/api` must match backend port

**Type errors in build**:
- Run `npm run typecheck` locally to catch before push
- Check strict mode in `tsconfig.json`
- Ensure all Prisma types generated: `npm run prisma:generate`

## Code Style

**Naming**:
- Services: `{domain}.service.ts`, class `{Domain}Service`
- Controllers: `{domain}.controller.ts`, class `{Domain}Controller`
- Repositories: `{domain}.repository.ts` (interface), `prisma-{domain}.repository.ts` (impl)
- DTOs: `{action}-{domain}.dto.ts`, class `{Action}{Domain}Dto`
- Use camelCase for variables/methods, PascalCase for classes/enums

**Imports**:
- Absolute paths via `@/...` aliases (not relative `../..`)
- Group imports: Node → NestJS/packages → local (one blank line between groups)

**Error Handling**:
- Use NestJS exceptions: `BadRequestException`, `UnauthorizedException`, `ForbiddenException`, `NotFoundException`
- Global filter catches and formats all exceptions
- Include user-facing message + request ID for support

**Comments**:
- Avoid obvious comments ("increment counter")
- Add comments for WHY (non-obvious invariant, workaround for bug, hidden constraint)
- Use JSDoc for public API methods

## Performance Notes

**Queries**:
- Prisma includes relationships lazily; explicit `.include()` for eager loading
- Indexes on `status`, `createdAt`, `clientId` for common filters
- Pagination: Use `skip` + `take` in repositories

**Caching**:
- React Query handles client cache with stale-while-revalidate
- Backend: No client-side cache layer yet (future: Redis for hot data)

**Rate Limiting**:
- 120 requests/60s globally (ThrottlerModule)
- Auth endpoints: tighter limits in `auth-throttler.guard.ts`

## Frontend Architecture Details

**State Management**:
- Server state: React Query (useQuery/useMutation)
- Auth state: Zustand store (`app/providers/auth-store.ts` or similar)
- UI state: React hooks (useState) per component

**Routing**:
- React Router v7 (dynamic imports for code splitting)
- Layout routes in `app/router/` (ProtectedRoute, GuestRoute)
- Metadata (title, breadcrumbs) via route config or context

**API Client**:
- Axios instance with JWT injection middleware
- Centralized error handling (401 → re-login, 5xx → toast)
- No hardcoded URLs (use env vars or relative paths)

## Known Limitations & TODOs

- Soft deletes not auto-filtered in Prisma queries (must add WHERE clauses)
- No pagination on all list endpoints (add offset/limit DTO)
- Notifications: In-app only; e-mail/SMS/WhatsApp drivers ready but not integrated
- Search/filtering: Basic equality; no full-text search yet
- Attachments: Local storage; S3/MinIO not integrated
- Reports: CSV only; PDF/Excel roadmap
- No audit trail for document updates (add in future iteration)
