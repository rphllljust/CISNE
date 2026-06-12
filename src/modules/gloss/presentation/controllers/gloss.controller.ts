import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';

import { Roles } from '../../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../common/guards/roles.guard';
import { GlossService } from '../../application/services/gloss.service';
import { CreateGlossDto, UpdateGlossDto } from '../dto/create-gloss.dto';

@ApiTags('Glosas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('gloss')
export class GlossController {
  constructor(private glossService: GlossService) {}

  @Get()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Listar glosas' })
  async list(
    @Query('measurementId') measurementId?: string,
    @Query('status') status?: string
  ) {
    return this.glossService.findAll(measurementId, status);
  }

  @Get(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER', 'SUPERVISOR')
  @ApiOperation({ summary: 'Obter detalhe da glosa' })
  async findOne(@Param('id') id: string) {
    return this.glossService.findOne(id);
  }

  @Post()
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Criar glosa' })
  async create(@Body() dto: CreateGlossDto) {
    return this.glossService.create(dto);
  }

  @Put(':id')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @ApiOperation({ summary: 'Atualizar glosa' })
  async update(@Param('id') id: string, @Body() dto: UpdateGlossDto) {
    return this.glossService.update(id, dto);
  }

  @Post(':id/approve')
  @Roles('SUPER_ADMIN', 'OPERATIONS_MANAGER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Aprovar glosa' })
  async approve(@Param('id') id: string) {
    return this.glossService.approve(id);
  }
}
