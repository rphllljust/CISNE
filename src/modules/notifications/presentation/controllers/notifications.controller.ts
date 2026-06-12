import { Body, Controller, Get, Header, Param, Patch, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';

import { CurrentUser } from '../../../../common/decorators/current-user.decorator';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import { ListNotificationsQueryDto } from '../../application/dto/list-notifications-query.dto';
import { MarkNotificationReadDto } from '../../application/dto/mark-notification-read.dto';
import {
  UpdateNotificationPreferencesDto
} from '../../application/dto/update-notification-preferences.dto';
import { NotificationsService } from '../../application/services/notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'Lista notificacoes do usuario autenticado' })
  async list(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: ListNotificationsQueryDto
  ): Promise<unknown> {
    return this.notificationsService.listForUser(user, query);
  }

  @Get('me')
  @ApiOperation({ summary: 'Lista notificacoes internas do usuario autenticado' })
  async listForMe(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: ListNotificationsQueryDto
  ): Promise<unknown> {
    return this.notificationsService.listForUser(user, query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Resumo das notificacoes visiveis ao usuario' })
  async summary(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: ListNotificationsQueryDto
  ): Promise<unknown> {
    return this.notificationsService.getSummary(user, query);
  }

  @Get('export.csv')
  @ApiOperation({ summary: 'Exporta notificacoes em CSV' })
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="notifications.csv"')
  async exportCsv(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: ListNotificationsQueryDto,
    @Res({ passthrough: true }) res: Response
  ): Promise<string> {
    void res;
    return this.notificationsService.exportCsv(user, query);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Contador de notificacoes nao lidas' })
  async unreadCount(
    @CurrentUser() user: JwtUserPayload,
    @Query() query: ListNotificationsQueryDto
  ): Promise<unknown> {
    return this.notificationsService.getUnreadCount(user, query);
  }

  @Get('preferences')
  @ApiOperation({ summary: 'Preferencias de notificacao do usuario' })
  async preferences(@CurrentUser() user: JwtUserPayload): Promise<unknown> {
    return this.notificationsService.getPreferences(user);
  }

  @Patch('preferences')
  @ApiOperation({ summary: 'Atualiza preferencia de notificacao' })
  async updatePreferences(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: UpdateNotificationPreferencesDto
  ): Promise<unknown> {
    return this.notificationsService.updatePreferences(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalhe da notificacao' })
  async detail(@CurrentUser() user: JwtUserPayload, @Param('id') id: string): Promise<unknown> {
    return this.notificationsService.getById(user, id);
  }

  @Patch(':id/read')
  @ApiOperation({ summary: 'Marca notificacao como lida' })
  async markRead(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string
  ): Promise<{ message: string }> {
    await this.notificationsService.markAsRead(user, id);
    return { message: 'Notificacao marcada como lida' };
  }

  @Patch(':id/unread')
  @ApiOperation({ summary: 'Marca notificacao como nao lida' })
  async markUnread(
    @CurrentUser() user: JwtUserPayload,
    @Param('id') id: string
  ): Promise<{ message: string }> {
    await this.notificationsService.markAsUnread(user, id);
    return { message: 'Notificacao marcada como nao lida' };
  }

  @Patch('me/read')
  @ApiOperation({ summary: 'Marca notificacao como lida (compatibilidade)' })
  async markReadCompat(
    @CurrentUser() user: JwtUserPayload,
    @Body() dto: MarkNotificationReadDto
  ): Promise<{ message: string }> {
    await this.notificationsService.markAsRead(user, dto.notificationId);
    return { message: 'Notificacao marcada como lida' };
  }

  @Patch('mark-all-read')
  @ApiOperation({ summary: 'Marca todas as notificacoes como lidas' })
  async markAllRead(@CurrentUser() user: JwtUserPayload): Promise<{ message: string; updated: number }> {
    const result = await this.notificationsService.markAllAsRead(user);
    return { message: 'Notificacoes marcadas como lidas', updated: result.updated };
  }

  @Patch(':id/archive')
  @ApiOperation({ summary: 'Arquiva notificacao' })
  async archive(@CurrentUser() user: JwtUserPayload, @Param('id') id: string): Promise<{ message: string }> {
    await this.notificationsService.archive(user, id);
    return { message: 'Notificacao arquivada' };
  }
}
