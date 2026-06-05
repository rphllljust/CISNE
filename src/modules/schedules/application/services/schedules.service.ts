import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, ScheduleConfirmationStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { ListSchedulesQueryDto } from '../dto/list-schedules-query.dto';

@Injectable()
export class SchedulesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: ListSchedulesQueryDto): Promise<{
    items: unknown[];
    total: number;
  }> {
    const where: Prisma.ScheduleWhereInput = {
      ...(query.technicianId ? { technicianId: query.technicianId } : {}),
      ...(query.teamId ? { teamId: query.teamId } : {}),
      ...(query.status ? { serviceOrder: { status: query.status } } : {}),
      ...(query.startDate || query.endDate
        ? {
            AND: [
              ...(query.startDate ? [{ scheduledEnd: { gte: new Date(query.startDate) } }] : []),
              ...(query.endDate ? [{ scheduledStart: { lte: new Date(query.endDate) } }] : [])
            ]
          }
        : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.schedule.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { scheduledStart: 'asc' },
        include: {
          serviceOrder: {
            select: {
              id: true,
              orderNumber: true,
              title: true,
              status: true,
              client: {
                select: {
                  id: true,
                  name: true
                }
              }
            }
          },
          technician: {
            select: {
              id: true,
              fullName: true
            }
          },
          team: {
            select: {
              id: true,
              name: true
            }
          }
        }
      }),
      this.prisma.schedule.count({ where })
    ]);

    return { items, total };
  }

  async findById(id: string): Promise<unknown> {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id },
      include: {
        serviceOrder: {
          select: {
            id: true,
            orderNumber: true,
            title: true,
            status: true,
            client: {
              select: {
                id: true,
                name: true
              }
            }
          }
        },
        technician: {
          select: {
            id: true,
            fullName: true
          }
        },
        team: {
          select: {
            id: true,
            name: true
          }
        }
      }
    });

    if (!schedule) {
      throw new NotFoundException('Agendamento nao encontrado');
    }

    return schedule;
  }

  async confirm(id: string): Promise<{ message: string }> {
    const schedule = await this.prisma.schedule.findUnique({
      where: { id }
    });

    if (!schedule) {
      throw new NotFoundException('Agendamento nao encontrado');
    }

    await this.prisma.schedule.update({
      where: { id },
      data: {
        confirmationStatus: ScheduleConfirmationStatus.CONFIRMED,
        confirmedAt: new Date()
      }
    });

    return { message: 'Agendamento confirmado com sucesso' };
  }
}
