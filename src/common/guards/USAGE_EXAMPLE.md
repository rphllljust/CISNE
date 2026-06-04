# Como Usar os Guards de Validação

## Overview
Os guards implementados protegem endpoints validando regras de negócio críticas antes de executar a ação.

## Guards Disponíveis

### 1. ContractActiveGuard
Valida se o contrato está ACTIVE

```typescript
import { ContractActiveGuard } from '@/common/guards';
import { UseGuards } from '@nestjs/common';

@UseGuards(ContractActiveGuard)
@Post(':contractId/schedule')
scheduleServiceOrder(
  @Param('contractId') contractId: string,
  @Body() body: CreateScheduleDto
) {
  // Guard já validou que contrato existe e está ACTIVE
}
```

**Busca contractId em:**
- `request.body.contractId`
- `request.params.contractId`
- `request.query.contractId`

---

### 2. VehicleAvailableGuard
Valida se o veículo está disponível (não em manutenção, bloqueado, etc)

```typescript
import { VehicleAvailableGuard } from '@/common/guards';

@UseGuards(VehicleAvailableGuard)
@Post('schedule')
scheduleWithVehicle(
  @Body() body: CreateScheduleDto
) {
  // Guard validou que vehicle está DISPONIVEL
  // Se vehicleId não fornecido, permite (é opcional)
}
```

**Busca vehicleId em:**
- `request.body.vehicleId`
- `request.params.vehicleId`
- `request.query.vehicleId`

**Nota:** Se vehicleId não fornecido, o guard retorna true (é opcional)

---

### 3. DriverAvailableGuard
Valida se o motorista está disponível (CNH não vencida, não bloqueado)

```typescript
import { DriverAvailableGuard } from '@/common/guards';

@UseGuards(DriverAvailableGuard)
@Post('schedule')
scheduleWithDriver(
  @Body() body: CreateScheduleDto
) {
  // Guard validou que driver está DISPONIVEL e CNH é válida
  // Se driverId não fornecido, permite (é opcional)
}
```

**Busca driverId em:**
- `request.body.driverId`
- `request.params.driverId`
- `request.query.driverId`

**Nota:** Se driverId não fornecido, o guard retorna true (é opcional)

---

### 4. ServiceOrderInvoiceableGuard
Valida se a OS pode ser faturada (status COMPLETED ou REOPENED)

```typescript
import { ServiceOrderInvoiceableGuard } from '@/common/guards';

@UseGuards(ServiceOrderInvoiceableGuard)
@Post(':id/invoice')
createInvoice(
  @Param('id') serviceOrderId: string
) {
  // Guard validou que OS pode ser faturada
}
```

**Busca serviceOrderId em:**
- `request.body.serviceOrderId`
- `request.params.serviceOrderId`
- `request.params.id`
- `request.query.serviceOrderId`

---

### 5. ServiceOrderValidatableGuard
Valida se a OS pode ser validada (status COMPLETED ou REOPENED)

```typescript
import { ServiceOrderValidatableGuard } from '@/common/guards';

@UseGuards(ServiceOrderValidatableGuard)
@Post(':id/validate')
validateServiceOrder(
  @Param('id') serviceOrderId: string,
  @Body() body: ValidateServiceOrderDto
) {
  // Guard validou que OS pode ser validada
}
```

**Busca serviceOrderId em:**
- `request.body.serviceOrderId`
- `request.params.serviceOrderId`
- `request.params.id`
- `request.query.serviceOrderId`

---

## Combinando Múltiplos Guards

```typescript
@UseGuards(ContractActiveGuard, VehicleAvailableGuard, DriverAvailableGuard)
@Post('schedule')
scheduleOrder(
  @Body() body: CreateScheduleDto
) {
  // Guard 1: contrato está ativo
  // Guard 2: veículo está disponível (se fornecido)
  // Guard 3: motorista está disponível (se fornecido)
}
```

---

## Como os Guards Funcionam

1. **Extração de ID**: O guard procura o ID necessário em body, params ou query
2. **Validação**: Chama BusinessRulesService para validar a regra
3. **Resultado**:
   - ✅ Se válido: retorna `true` e permite acesso ao endpoint
   - ❌ Se inválido: lança `BadRequestException` com mensagem explicativa

---

## Tratamento de Erros

Quando um guard falha, a exception é automaticamente convertida em resposta HTTP:

```json
{
  "statusCode": 400,
  "message": "Veículo ABC-1234 está em MANUTENÇÃO e não pode ser agendado.",
  "error": "Bad Request"
}
```

---

## Exemplo Completo: Criar Agendamento

```typescript
import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { 
  ContractActiveGuard, 
  VehicleAvailableGuard, 
  DriverAvailableGuard 
} from '@/common/guards';
import { CreateScheduleDto } from './dto/create-schedule.dto';

@Controller('schedules')
export class SchedulesController {
  constructor(private schedulesService: SchedulesService) {}

  @UseGuards(
    ContractActiveGuard,
    VehicleAvailableGuard,
    DriverAvailableGuard
  )
  @Post()
  async create(@Body() createScheduleDto: CreateScheduleDto) {
    // Todos os guards já validaram as regras
    // Agora é seguro criar o agendamento
    return this.schedulesService.create(createScheduleDto);
  }
}
```

**Request válida:**
```json
{
  "contractId": "contract-123",
  "vehicleId": "vehicle-456",
  "driverId": "driver-789",
  "scheduledStart": "2026-06-05T08:00:00Z",
  "scheduledEnd": "2026-06-05T12:00:00Z"
}
```

**Request inválida (contrato inativo):**
```json
{
  "contractId": "contract-inactive",
  "vehicleId": "vehicle-456",
  "driverId": "driver-789",
  "scheduledStart": "2026-06-05T08:00:00Z",
  "scheduledEnd": "2026-06-05T12:00:00Z"
}
```

**Response (400 Bad Request):**
```json
{
  "statusCode": 400,
  "message": "Contrato \"Projeto AMAGGI\" não está ativo. Status atual: DRAFT",
  "error": "Bad Request"
}
```

---

## Testes

Todos os guards têm testes unitários abrangentes:

```bash
npm test -- src/common/guards/*.spec.ts
```

**Cobertura:**
- ✅ Validação bem-sucedida
- ✅ Validação falha
- ✅ Busca de ID em diferentes locais (body, params, query)
- ✅ Tratamento de IDs faltando
- ✅ Comportamento de campos opcionais
