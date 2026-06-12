import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import { Roles } from '../../../../common/decorators/roles.decorator';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CreateSupplierBankAccountDto,
  CreateSupplierContactDto,
  CreateSupplierContractDto,
  CreateSupplierDocumentDto,
  CreateSupplierDto,
  CreateSupplierHistoryDto,
  CreateSupplierOperationalLinkDto,
  ListExpiringSupplierContractsQueryDto,
  ListSuppliersQueryDto,
  UpdateSupplierBankAccountDto,
  UpdateSupplierContactDto,
  UpdateSupplierDocumentDto,
  UpdateSupplierDto,
  UpdateSupplierOperationalLinkDto
} from '../../application/dto/suppliers.dto';
import { SuppliersService } from '../../application/services/suppliers.service';

@ApiTags('Suppliers')
@ApiBearerAuth()
@Controller('suppliers')
export class SuppliersController {
  constructor(private readonly suppliersService: SuppliersService) {}

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Cria fornecedor e dados cadastrais' })
  async create(
    @Body() dto: CreateSupplierDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.create(dto, actor);
  }

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista fornecedores com filtros' })
  async findAll(@Query() query: ListSuppliersQueryDto): Promise<unknown> {
    return this.suppliersService.findAll(query);
  }

  @Get('summary')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Resumo consolidado de fornecedores' })
  async summary(@Query() query: ListSuppliersQueryDto): Promise<unknown> {
    return this.suppliersService.summary(query);
  }

  @Get('contracts/expiring')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Lista contratos de fornecedores proximos do vencimento' })
  async listExpiringContracts(
    @Query() query: ListExpiringSupplierContractsQueryDto
  ): Promise<unknown> {
    return this.suppliersService.listExpiringContracts(query);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Detalha fornecedor com contratos e ativos vinculados' })
  async findById(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.suppliersService.findById(id);
  }

  @Get(':id/contacts')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista contatos do fornecedor' })
  async listContacts(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.suppliersService.listSupplierContacts(id);
  }

  @Get(':id/bank-accounts')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista contas bancarias do fornecedor' })
  async listBankAccounts(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.suppliersService.listSupplierBankAccounts(id);
  }

  @Get(':id/documents')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista documentos do fornecedor' })
  async listDocuments(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.suppliersService.listSupplierDocuments(id);
  }

  @Get(':id/links')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR', 'ATTENDANT')
  @ApiOperation({ summary: 'Lista vinculos operacionais do fornecedor' })
  async listOperationalLinks(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.suppliersService.listSupplierOperationalLinks(id);
  }

  @Get(':id/history')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Lista historico do fornecedor' })
  async listHistory(@Param('id', ParseUUIDPipe) id: string): Promise<unknown> {
    return this.suppliersService.listSupplierHistory(id);
  }

  @Patch(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza fornecedor' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSupplierDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.update(id, dto, actor);
  }

  @Delete(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Exclusao logica de fornecedor' })
  async remove(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<{ message: string }> {
    await this.suppliersService.remove(id, actor);
    return { message: 'Fornecedor removido com sucesso' };
  }

  @Post(':id/contracts')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adiciona contrato ao fornecedor' })
  async addContract(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateSupplierContractDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.addContract(id, dto, actor);
  }

  @Post(':id/contacts')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adiciona contato ao fornecedor' })
  async addContact(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateSupplierContactDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.addContact(id, dto, actor);
  }

  @Patch(':id/contacts/:contactId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza contato do fornecedor' })
  async updateContact(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('contactId', ParseUUIDPipe) contactId: string,
    @Body() dto: UpdateSupplierContactDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.updateContact(id, contactId, dto, actor);
  }

  @Delete(':id/contacts/:contactId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Desativa contato do fornecedor' })
  async removeContact(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('contactId', ParseUUIDPipe) contactId: string,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<{ message: string }> {
    await this.suppliersService.removeContact(id, contactId, actor);
    return { message: 'Contato desativado com sucesso' };
  }

  @Post(':id/bank-accounts')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adiciona conta bancaria ao fornecedor' })
  async addBankAccount(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateSupplierBankAccountDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.addBankAccount(id, dto, actor);
  }

  @Patch(':id/bank-accounts/:bankAccountId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza conta bancaria do fornecedor' })
  async updateBankAccount(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('bankAccountId', ParseUUIDPipe) bankAccountId: string,
    @Body() dto: UpdateSupplierBankAccountDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.updateBankAccount(id, bankAccountId, dto, actor);
  }

  @Delete(':id/bank-accounts/:bankAccountId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Desativa conta bancaria do fornecedor' })
  async removeBankAccount(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('bankAccountId', ParseUUIDPipe) bankAccountId: string,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<{ message: string }> {
    await this.suppliersService.removeBankAccount(id, bankAccountId, actor);
    return { message: 'Conta bancaria desativada com sucesso' };
  }

  @Post(':id/documents')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adiciona documento ao fornecedor' })
  async addDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateSupplierDocumentDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.addDocument(id, dto, actor);
  }

  @Patch(':id/documents/:documentId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza documento do fornecedor' })
  async updateDocument(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('documentId', ParseUUIDPipe) documentId: string,
    @Body() dto: UpdateSupplierDocumentDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.updateDocument(id, documentId, dto, actor);
  }

  @Post(':id/links')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adiciona vinculo operacional ao fornecedor' })
  async addOperationalLink(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateSupplierOperationalLinkDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.addOperationalLink(id, dto, actor);
  }

  @Patch(':id/links/:linkId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualiza vinculo operacional do fornecedor' })
  async updateOperationalLink(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
    @Body() dto: UpdateSupplierOperationalLinkDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.updateOperationalLink(id, linkId, dto, actor);
  }

  @Delete(':id/links/:linkId')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Desativa vinculo operacional do fornecedor' })
  async removeOperationalLink(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('linkId', ParseUUIDPipe) linkId: string,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<{ message: string }> {
    await this.suppliersService.removeOperationalLink(id, linkId, actor);
    return { message: 'Vinculo operacional removido com sucesso' };
  }

  @Post(':id/history')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Adiciona registro manual de historico ao fornecedor' })
  async createHistory(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateSupplierHistoryDto,
    @CurrentUser() actor: JwtUserPayload
  ): Promise<unknown> {
    return this.suppliersService.createHistory(id, dto, actor);
  }
}
