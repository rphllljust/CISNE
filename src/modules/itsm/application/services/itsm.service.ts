import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve, sep } from 'node:path';

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException
} from '@nestjs/common';
import {
  AttachmentCategory,
  ChangeStatus,
  CommentVisibility,
  Priority,
  ProblemActionStatus,
  ProblemStatus,
  Prisma
} from '@prisma/client';

import { getUploadsRoot } from '../../../../common/utils/uploads-root';
import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import { AuditService } from '../../../audit/application/services/audit.service';
import type { JwtUserPayload } from '../../../auth/domain/interfaces/jwt-user-payload.interface';
import {
  CreateChangeRequestDto,
  CreateProblemActionPlanDto,
  CreateProblemAttachmentDto,
  CreateProblemCommentDto,
  CreateProblemIncidentDto,
  CreateProblemRecordDto,
  CreateProblemRiskDto,
  ItsmMetricsQueryDto,
  ListChangeRequestsQueryDto,
  ListProblemRecordsQueryDto,
  UpdateChangeRequestDto,
  UpdateProblemActionPlanDto,
  UpdateProblemRecordDto
} from '../dto/itsm.dto';

type UploadableFile = { originalname: string; mimetype: string; size: number; buffer: Buffer };

@Injectable()
export class ItsmService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  async createProblem(dto: CreateProblemRecordDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const existing = await this.prisma.problemRecord.findUnique({
      where: { code: dto.code },
      select: { id: true }
    });

    if (existing) {
      throw new ConflictException('Codigo de problema ja cadastrado');
    }

    const created = await this.prisma.problemRecord.create({
      data: {
        code: dto.code,
        title: dto.title,
        description: dto.description,
        priority: dto.priority,
        impact: dto.impact,
        rootCause: dto.rootCause,
        workaround: dto.workaround,
        ownerId: dto.ownerId,
        openedById: actor.sub,
        relatedServiceOrderId: dto.relatedServiceOrderId
      },
      include: this.problemDetailInclude()
    });

    await this.recordProblemHistory(created.id, actor.sub, {
      action: 'PROBLEM_CREATED',
      title: 'Problema registrado',
      description: created.title,
      toStatus: created.status,
      metadata: { code: created.code, priority: created.priority }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_CREATED',
      resource: 'problem_record',
      resourceId: created.id,
      metadata: { code: created.code, priority: created.priority }
    });

    return this.mapProblem(created);
  }

  async listProblems(query: ListProblemRecordsQueryDto): Promise<{
    items: Record<string, unknown>[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));

    const where: Prisma.ProblemRecordWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.ownerId ? { ownerId: query.ownerId } : {}),
      ...(query.openedById ? { openedById: query.openedById } : {}),
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: 'insensitive' } },
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
              { impact: { contains: query.search, mode: 'insensitive' } },
              { rootCause: { contains: query.search, mode: 'insensitive' } },
              { workaround: { contains: query.search, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const [items, total] = await this.prisma.$transaction([
      this.prisma.problemRecord.findMany({
        where,
        include: this.problemListInclude(),
        skip: (page - 1) * limit,
        take: limit,
        orderBy: this.buildProblemsOrderBy(query.sort)
      }),
      this.prisma.problemRecord.count({ where })
    ]);

    return {
      items: items.map((item) => this.mapProblem(item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async findProblemById(id: string): Promise<Record<string, unknown>> {
    const problem = await this.prisma.problemRecord.findUnique({
      where: { id },
      include: this.problemDetailInclude()
    });

    if (!problem) {
      throw new NotFoundException('Problema nao encontrado');
    }

    return this.mapProblem(problem);
  }

  async updateProblem(id: string, dto: UpdateProblemRecordDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const existing = await this.prisma.problemRecord.findUnique({
      where: { id }
    });

    if (!existing) {
      throw new NotFoundException('Problema nao encontrado');
    }

    if (dto.status === ProblemStatus.RESOLVED && !dto.resolvedAt && !existing.resolvedAt) {
      dto.resolvedAt = new Date().toISOString();
    }

    if (dto.status === ProblemStatus.CLOSED && !dto.closedAt) {
      dto.closedAt = new Date().toISOString();
    }

    const updated = await this.prisma.problemRecord.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
        priority: dto.priority,
        impact: dto.impact,
        rootCause: dto.rootCause,
        workaround: dto.workaround,
        ownerId: dto.ownerId,
        resolvedAt: dto.resolvedAt ? new Date(dto.resolvedAt) : undefined,
        closedAt: dto.closedAt ? new Date(dto.closedAt) : undefined
      },
      include: this.problemDetailInclude()
    });

    await this.recordProblemHistory(id, actor.sub, {
      action: 'PROBLEM_UPDATED',
      title: 'Problema atualizado',
      description: updated.title,
      fromStatus: existing.status,
      toStatus: updated.status,
      metadata: { changes: dto }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_UPDATED',
      resource: 'problem_record',
      resourceId: id,
      oldValues: existing,
      newValues: updated
    });

    return this.mapProblem(updated);
  }

  async addProblemComment(
    problemId: string,
    dto: CreateProblemCommentDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureProblemExists(problemId);

    const comment = await this.prisma.problemComment.create({
      data: {
        problemId,
        authorId: actor.sub,
        visibility: dto.visibility ?? CommentVisibility.INTERNAL,
        message: dto.message
      },
      include: {
        author: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });

    await this.recordProblemHistory(problemId, actor.sub, {
      action: 'PROBLEM_COMMENT_CREATED',
      title: 'Comentario adicionado',
      description: dto.message,
      metadata: { visibility: comment.visibility }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_COMMENT_CREATED',
      resource: 'problem_comment',
      resourceId: comment.id,
      metadata: { problemId, visibility: comment.visibility }
    });

    return comment;
  }

  async listProblemComments(problemId: string): Promise<Record<string, unknown>[]> {
    await this.ensureProblemExists(problemId);
    const comments = await this.prisma.problemComment.findMany({
      where: { problemId },
      include: {
        author: {
          select: { id: true, fullName: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return comments;
  }

  async uploadProblemAttachment(
    problemId: string,
    file: UploadableFile,
    actor: JwtUserPayload,
    dto: CreateProblemAttachmentDto
  ): Promise<Record<string, unknown>> {
    await this.ensureProblemExists(problemId);

    const storagePath = await this.writeUploadedFile(file, problemId);
    const attachment = await this.prisma.problemAttachment.create({
      data: {
        problemId,
        uploaderId: actor.sub,
        fileName: file.originalname,
        originalFileName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath,
        category: dto.category ?? AttachmentCategory.DOCUMENT
      },
      include: {
        uploader: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });

    await this.recordProblemHistory(problemId, actor.sub, {
      action: 'PROBLEM_ATTACHMENT_UPLOADED',
      title: 'Anexo enviado',
      description: file.originalname,
      metadata: { storagePath, category: attachment.category }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_ATTACHMENT_UPLOADED',
      resource: 'problem_attachment',
      resourceId: attachment.id,
      metadata: { problemId, storagePath, category: attachment.category }
    });

    return this.mapAttachment(attachment);
  }

  async listProblemAttachments(problemId: string): Promise<Record<string, unknown>[]> {
    await this.ensureProblemExists(problemId);
    const attachments = await this.prisma.problemAttachment.findMany({
      where: { problemId },
      include: {
        uploader: {
          select: { id: true, fullName: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return attachments.map((attachment) => this.mapAttachment(attachment));
  }

  async addProblemIncident(
    problemId: string,
    dto: CreateProblemIncidentDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureProblemExists(problemId);

    const incident = await this.prisma.problemIncident.create({
      data: {
        problemId,
        serviceOrderId: dto.serviceOrderId,
        incidentCode: dto.incidentCode,
        title: dto.title,
        description: dto.description,
        source: dto.source
      }
    });

    await this.recordProblemHistory(problemId, actor.sub, {
      action: 'PROBLEM_INCIDENT_LINKED',
      title: 'Incidente vinculado',
      description: dto.title,
      metadata: incident
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_INCIDENT_LINKED',
      resource: 'problem_incident',
      resourceId: incident.id,
      metadata: { problemId, serviceOrderId: dto.serviceOrderId, incidentCode: dto.incidentCode }
    });

    return incident;
  }

  async listProblemIncidents(problemId: string): Promise<Record<string, unknown>[]> {
    await this.ensureProblemExists(problemId);
    return this.prisma.problemIncident.findMany({
      where: { problemId },
      orderBy: { reportedAt: 'desc' }
    });
  }

  async addProblemAction(
    problemId: string,
    dto: CreateProblemActionPlanDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureProblemExists(problemId);

    const action = await this.prisma.problemActionPlan.create({
      data: {
        problemId,
        title: dto.title,
        description: dto.description,
        ownerId: dto.ownerId,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
        status: dto.status ?? ProblemActionStatus.OPEN
      },
      include: {
        owner: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });

    await this.recordProblemHistory(problemId, actor.sub, {
      action: 'PROBLEM_ACTION_CREATED',
      title: 'Plano de acao criado',
      description: dto.title,
      metadata: action
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_ACTION_CREATED',
      resource: 'problem_action',
      resourceId: action.id,
      metadata: { problemId, status: action.status }
    });

    return action;
  }

  async updateProblemAction(
    problemId: string,
    actionId: string,
    dto: UpdateProblemActionPlanDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureProblemExists(problemId);

    const existing = await this.prisma.problemActionPlan.findFirst({
      where: { id: actionId, problemId }
    });

    if (!existing) {
      throw new NotFoundException('Acao nao encontrada');
    }

    const updated = await this.prisma.problemActionPlan.update({
      where: { id: actionId },
      data: {
        title: dto.title,
        description: dto.description,
        ownerId: dto.ownerId,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
        status: dto.status,
        completedAt:
          dto.completedAt !== undefined
            ? dto.completedAt
              ? new Date(dto.completedAt)
              : null
            : undefined
      },
      include: {
        owner: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });

    await this.recordProblemHistory(problemId, actor.sub, {
      action: 'PROBLEM_ACTION_UPDATED',
      title: 'Plano de acao atualizado',
      description: updated.title,
      metadata: { before: existing, after: updated }
    });

    return updated;
  }

  async listProblemActions(problemId: string): Promise<Record<string, unknown>[]> {
    await this.ensureProblemExists(problemId);
    const actions = await this.prisma.problemActionPlan.findMany({
      where: { problemId },
      include: {
        owner: {
          select: { id: true, fullName: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return actions;
  }

  async addProblemRisk(
    problemId: string,
    dto: CreateProblemRiskDto,
    actor: JwtUserPayload
  ): Promise<Record<string, unknown>> {
    await this.ensureProblemExists(problemId);

    const risk = await this.prisma.problemRisk.create({
      data: {
        problemId,
        title: dto.title,
        description: dto.description,
        severity: dto.severity ?? Priority.MEDIUM,
        mitigation: dto.mitigation,
        ownerId: dto.ownerId,
        status: dto.status ?? 'OPEN'
      },
      include: {
        owner: {
          select: { id: true, fullName: true, email: true }
        }
      }
    });

    await this.recordProblemHistory(problemId, actor.sub, {
      action: 'PROBLEM_RISK_CREATED',
      title: 'Risco registrado',
      description: dto.title,
      metadata: risk
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'PROBLEM_RISK_CREATED',
      resource: 'problem_risk',
      resourceId: risk.id,
      metadata: { problemId, severity: risk.severity, status: risk.status }
    });

    return risk;
  }

  async listProblemRisks(problemId: string): Promise<Record<string, unknown>[]> {
    await this.ensureProblemExists(problemId);
    return this.prisma.problemRisk.findMany({
      where: { problemId },
      include: {
        owner: {
          select: { id: true, fullName: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async listProblemTimeline(problemId: string): Promise<Record<string, unknown>[]> {
    const [problem, comments, attachments, incidents, actions, risks] = await Promise.all([
      this.prisma.problemRecord.findUnique({
        where: { id: problemId },
        include: {
          history: {
            include: {
              actor: {
                select: { id: true, fullName: true, email: true }
              }
            },
            orderBy: { createdAt: 'desc' }
          }
        }
      }),
      this.prisma.problemComment.findMany({
        where: { problemId },
        include: {
          author: {
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.problemAttachment.findMany({
        where: { problemId },
        include: {
          uploader: {
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.problemIncident.findMany({ where: { problemId }, orderBy: { reportedAt: 'desc' } }),
      this.prisma.problemActionPlan.findMany({
        where: { problemId },
        include: {
          owner: {
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      }),
      this.prisma.problemRisk.findMany({
        where: { problemId },
        include: {
          owner: {
            select: { id: true, fullName: true, email: true }
          }
        },
        orderBy: { createdAt: 'desc' }
      })
    ]);

    if (!problem) {
      throw new NotFoundException('Problema nao encontrado');
    }

    const timeline = [
      ...problem.history.map((entry) => ({
        id: entry.id,
        kind: 'HISTORY',
        title: entry.title,
        description: entry.description,
        createdAt: entry.createdAt,
        actor: entry.actor
      })),
      ...comments.map((entry) => ({
        id: entry.id,
        kind: 'COMMENT',
        title: 'Comentario',
        description: entry.message,
        createdAt: entry.createdAt,
        actor: entry.author
      })),
      ...attachments.map((entry) => ({
        id: entry.id,
        kind: 'ATTACHMENT',
        title: entry.originalFileName,
        description: entry.category,
        createdAt: entry.createdAt,
        actor: entry.uploader
      })),
      ...incidents.map((entry) => ({
        id: entry.id,
        kind: 'INCIDENT',
        title: entry.title,
        description: entry.description,
        createdAt: entry.reportedAt
      })),
      ...actions.map((entry) => ({
        id: entry.id,
        kind: 'ACTION',
        title: entry.title,
        description: entry.description,
        createdAt: entry.createdAt,
        actor: entry.owner
      })),
      ...risks.map((entry) => ({
        id: entry.id,
        kind: 'RISK',
        title: entry.title,
        description: entry.description,
        createdAt: entry.createdAt,
        actor: entry.owner
      }))
    ].sort((a, b) => new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime());

    return timeline;
  }

  async createChange(dto: CreateChangeRequestDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const existing = await this.prisma.changeRequest.findUnique({
      where: { code: dto.code },
      select: { id: true }
    });

    if (existing) {
      throw new ConflictException('Codigo de mudanca ja cadastrado');
    }

    if (dto.problemId) {
      await this.ensureProblemExists(dto.problemId);
    }

    const created = await this.prisma.changeRequest.create({
      data: {
        code: dto.code,
        title: dto.title,
        description: dto.description,
        category: dto.category,
        riskLevel: dto.riskLevel,
        impactAnalysis: dto.impactAnalysis,
        implementationPlan: dto.implementationPlan,
        rollbackPlan: dto.rollbackPlan,
        requestedById: actor.sub,
        scheduledStartAt: dto.scheduledStartAt ? new Date(dto.scheduledStartAt) : undefined,
        scheduledEndAt: dto.scheduledEndAt ? new Date(dto.scheduledEndAt) : undefined,
        problemId: dto.problemId,
        relatedServiceOrderId: dto.relatedServiceOrderId
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'CHANGE_REQUEST_CREATED',
      resource: 'change_request',
      resourceId: created.id
    });

    return created;
  }

  async listChanges(query: ListChangeRequestsQueryDto): Promise<{
    items: Record<string, unknown>[];
    meta: { page: number; limit: number; total: number; totalPages: number };
  }> {
    const where: Prisma.ChangeRequestWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.category ? { category: query.category } : {}),
      ...(query.riskLevel ? { riskLevel: query.riskLevel } : {}),
      ...(query.search
        ? {
            OR: [
              { code: { contains: query.search, mode: 'insensitive' } },
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } }
            ]
          }
        : {})
    };

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(100, Math.max(1, query.limit || 20));

    const [items, total] = await this.prisma.$transaction([
      this.prisma.changeRequest.findMany({
        where,
        include: {
          problem: {
            select: {
              id: true,
              code: true,
              title: true,
              status: true
            }
          }
        },
        skip: (page - 1) * limit,
        take: limit,
        orderBy: this.buildChangesOrderBy(query.sort)
      }),
      this.prisma.changeRequest.count({ where })
    ]);

    return {
      items: items.map((item) => ({ ...item, type: item.category })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    };
  }

  async findChangeById(id: string): Promise<Record<string, unknown>> {
    const change = await this.prisma.changeRequest.findUnique({
      where: { id },
      include: { problem: true }
    });

    if (!change) {
      throw new NotFoundException('Mudanca nao encontrada');
    }

    return { ...change, type: change.category };
  }

  async updateChange(id: string, dto: UpdateChangeRequestDto, actor: JwtUserPayload): Promise<Record<string, unknown>> {
    const existing = await this.prisma.changeRequest.findUnique({
      where: { id }
    });

    if (!existing) {
      throw new NotFoundException('Mudanca nao encontrada');
    }

    if (dto.problemId) {
      await this.ensureProblemExists(dto.problemId);
    }

    const approvedNow = dto.status === ChangeStatus.APPROVED && existing.status !== ChangeStatus.APPROVED;
    const completedNow = dto.status === ChangeStatus.COMPLETED && existing.status !== ChangeStatus.COMPLETED;

    const updated = await this.prisma.changeRequest.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        category: dto.category,
        status: dto.status,
        riskLevel: dto.riskLevel,
        impactAnalysis: dto.impactAnalysis,
        implementationPlan: dto.implementationPlan,
        rollbackPlan: dto.rollbackPlan,
        problemId: dto.problemId,
        scheduledStartAt: dto.scheduledStartAt ? new Date(dto.scheduledStartAt) : undefined,
        scheduledEndAt: dto.scheduledEndAt ? new Date(dto.scheduledEndAt) : undefined,
        approvedAt: approvedNow ? new Date() : undefined,
        approvedById: approvedNow ? actor.sub : undefined,
        implementedAt: completedNow ? new Date() : undefined
      }
    });

    await this.auditService.register({
      actorId: actor.sub,
      action: 'CHANGE_REQUEST_UPDATED',
      resource: 'change_request',
      resourceId: id,
      oldValues: existing,
      newValues: updated
    });

    return { ...updated, type: updated.category };
  }

  async metrics(query: ItsmMetricsQueryDto): Promise<Record<string, unknown>> {
    const problemsWhere: Prisma.ProblemRecordWhereInput = query.onlyOpen
      ? {
          status: {
            in: [ProblemStatus.OPEN, ProblemStatus.UNDER_INVESTIGATION, ProblemStatus.KNOWN_ERROR]
          }
        }
      : {};

    const changesWhere: Prisma.ChangeRequestWhereInput = query.onlyOpen
      ? { status: { notIn: [ChangeStatus.COMPLETED, ChangeStatus.CANCELED] } }
      : {};

    const [totalProblems, totalChanges, linkedIncidents, resolvedProblems, openActions, openRisks] = await Promise.all([
      this.prisma.problemRecord.count({ where: problemsWhere }),
      this.prisma.changeRequest.count({ where: changesWhere }),
      this.prisma.problemIncident.count({ where: { problem: problemsWhere } }),
      this.prisma.problemRecord.findMany({
        where: {
          ...problemsWhere,
          resolvedAt: { not: null }
        },
        select: {
          openedAt: true,
          resolvedAt: true
        }
      }),
      this.prisma.problemActionPlan.count({
        where: {
          problem: problemsWhere,
          status: { notIn: [ProblemActionStatus.DONE, ProblemActionStatus.CANCELED] }
        }
      }),
      this.prisma.problemRisk.count({
        where: {
          problem: problemsWhere,
          status: { not: 'CLOSED' }
        }
      })
    ]);

    const meanResolutionHours = resolvedProblems.length
      ? Number(
          (
            resolvedProblems.reduce((acc, problem) => {
              const resolvedAt = problem.resolvedAt ?? problem.openedAt;
              return acc + (resolvedAt.getTime() - problem.openedAt.getTime()) / 3600000;
            }, 0) / resolvedProblems.length
          ).toFixed(2)
        )
      : 0;

    return {
      totalProblems,
      totalChanges,
      linkedIncidents,
      openActions,
      openRisks,
      meanResolutionHours
    };
  }

  private async ensureProblemExists(problemId: string): Promise<void> {
    const problem = await this.prisma.problemRecord.findUnique({
      where: { id: problemId },
      select: { id: true }
    });

    if (!problem) {
      throw new NotFoundException('Problema nao encontrado');
    }
  }

  private async recordProblemHistory(
    problemId: string,
    actorId: string | null,
    input: {
      action: string;
      title: string;
      description?: string;
      fromStatus?: ProblemStatus | null;
      toStatus?: ProblemStatus | null;
      metadata?: unknown;
    }
  ): Promise<void> {
    await this.prisma.problemHistory.create({
      data: {
        problemId,
        actorId,
        action: input.action,
        title: input.title,
        description: input.description,
        fromStatus: input.fromStatus ?? undefined,
        toStatus: input.toStatus ?? undefined,
        metadata: input.metadata as Prisma.InputJsonValue | undefined
      }
    });
  }

  private mapProblem(problem: Record<string, any>): Record<string, unknown> {
    return {
      ...problem,
      riskLevel: problem.priority,
      assignedTo: problem.owner
        ? { id: problem.owner.id, name: problem.owner.fullName, email: problem.owner.email }
        : null,
      openedBy: problem.openedBy
        ? { id: problem.openedBy.id, name: problem.openedBy.fullName, email: problem.openedBy.email }
        : null,
      incidentCount: problem._count?.incidents ?? problem.incidents?.length ?? 0,
      commentCount: problem._count?.comments ?? problem.comments?.length ?? 0,
      attachmentCount: problem._count?.attachments ?? problem.attachments?.length ?? 0,
      actionCount: problem._count?.actionPlans ?? problem.actionPlans?.length ?? 0,
      riskCount: problem._count?.risks ?? problem.risks?.length ?? 0,
      attachments: (problem.attachments ?? []).map((attachment: Record<string, any>) => this.mapAttachment(attachment)),
      comments: (problem.comments ?? []).map((comment: Record<string, any>) => ({
        ...comment,
        author: comment.author
          ? { id: comment.author.id, name: comment.author.fullName, email: comment.author.email }
          : null
      })),
      incidents: problem.incidents ?? [],
      actionPlans: (problem.actionPlans ?? []).map((action: Record<string, any>) => ({
        ...action,
        owner: action.owner
          ? { id: action.owner.id, name: action.owner.fullName, email: action.owner.email }
          : null
      })),
      risks: (problem.risks ?? []).map((risk: Record<string, any>) => ({
        ...risk,
        owner: risk.owner
          ? { id: risk.owner.id, name: risk.owner.fullName, email: risk.owner.email }
          : null
      })),
      changes: (problem.changeRequests ?? []).map((change: Record<string, any>) => ({
        ...change,
        type: change.category
      })),
      timeline: this.buildTimeline(problem)
    };
  }

  private buildTimeline(problem: Record<string, any>): Array<Record<string, unknown>> {
    const history = (problem.history ?? []).map((entry: Record<string, any>) => ({
      id: entry.id,
      kind: 'HISTORY',
      title: entry.title,
      description: entry.description,
      createdAt: entry.createdAt,
      actor: entry.actor
        ? { id: entry.actor.id, name: entry.actor.fullName, email: entry.actor.email }
        : null
    }));

    const comments = (problem.comments ?? []).map((entry: Record<string, any>) => ({
      id: entry.id,
      kind: 'COMMENT',
      title: 'Comentario',
      description: entry.message,
      createdAt: entry.createdAt,
      actor: entry.author
        ? { id: entry.author.id, name: entry.author.fullName, email: entry.author.email }
        : null
    }));

    const attachments = (problem.attachments ?? []).map((entry: Record<string, any>) => ({
      id: entry.id,
      kind: 'ATTACHMENT',
      title: entry.originalFileName,
      description: entry.category,
      createdAt: entry.createdAt,
      actor: entry.uploader
        ? { id: entry.uploader.id, name: entry.uploader.fullName, email: entry.uploader.email }
        : null
    }));

    const incidents = (problem.incidents ?? []).map((entry: Record<string, any>) => ({
      id: entry.id,
      kind: 'INCIDENT',
      title: entry.title,
      description: entry.description,
      createdAt: entry.reportedAt
    }));

    const actions = (problem.actionPlans ?? []).map((entry: Record<string, any>) => ({
      id: entry.id,
      kind: 'ACTION',
      title: entry.title,
      description: entry.description,
      createdAt: entry.createdAt,
      actor: entry.owner
        ? { id: entry.owner.id, name: entry.owner.fullName, email: entry.owner.email }
        : null
    }));

    const risks = (problem.risks ?? []).map((entry: Record<string, any>) => ({
      id: entry.id,
      kind: 'RISK',
      title: entry.title,
      description: entry.description,
      createdAt: entry.createdAt,
      actor: entry.owner
        ? { id: entry.owner.id, name: entry.owner.fullName, email: entry.owner.email }
        : null
    }));

    return [...history, ...comments, ...attachments, ...incidents, ...actions, ...risks].sort(
      (a, b) => new Date(String(b.createdAt)).getTime() - new Date(String(a.createdAt)).getTime()
    );
  }

  private problemListInclude() {
    return {
      owner: {
        select: {
          id: true,
          fullName: true,
          email: true
        }
      },
      openedBy: {
        select: {
          id: true,
          fullName: true,
          email: true
        }
      },
      _count: {
        select: {
          incidents: true,
          comments: true,
          attachments: true,
          actionPlans: true,
          risks: true,
          changeRequests: true
        }
      }
    } satisfies Prisma.ProblemRecordInclude;
  }

  private problemDetailInclude() {
    return {
      owner: {
        select: {
          id: true,
          fullName: true,
          email: true
        }
      },
      openedBy: {
        select: {
          id: true,
          fullName: true,
          email: true
        }
      },
      changeRequests: {
        include: {
          problem: {
            select: {
              id: true,
              code: true,
              title: true,
              status: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      },
      incidents: {
        orderBy: {
          reportedAt: 'desc'
        }
      },
      comments: {
        include: {
          author: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      },
      attachments: {
        include: {
          uploader: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      },
      history: {
        include: {
          actor: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      },
      actionPlans: {
        include: {
          owner: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      },
      risks: {
        include: {
          owner: {
            select: {
              id: true,
              fullName: true,
              email: true
            }
          }
        },
        orderBy: {
          createdAt: 'desc'
        }
      }
    } satisfies Prisma.ProblemRecordInclude;
  }

  private buildProblemsOrderBy(sort?: string): Prisma.ProblemRecordOrderByWithRelationInput {
    if (!sort) {
      return { createdAt: 'desc' };
    }

    const [field, direction] = sort.split(':');
    const allowedFields = new Set(['createdAt', 'updatedAt', 'openedAt', 'priority', 'status', 'code']);
    const safeField = allowedFields.has(field) ? field : 'createdAt';
    const safeDirection: Prisma.SortOrder = direction === 'asc' ? 'asc' : 'desc';

    return { [safeField]: safeDirection } as Prisma.ProblemRecordOrderByWithRelationInput;
  }

  private buildChangesOrderBy(sort?: string): Prisma.ChangeRequestOrderByWithRelationInput {
    if (!sort) {
      return { createdAt: 'desc' };
    }

    const [field, direction] = sort.split(':');
    const allowedFields = new Set(['createdAt', 'updatedAt', 'scheduledStartAt', 'riskLevel', 'status', 'code']);
    const safeField = allowedFields.has(field) ? field : 'createdAt';
    const safeDirection: Prisma.SortOrder = direction === 'asc' ? 'asc' : 'desc';

    return { [safeField]: safeDirection } as Prisma.ChangeRequestOrderByWithRelationInput;
  }

  private async writeUploadedFile(file: UploadableFile, problemId: string): Promise<string> {
    const safeBaseName = file.originalname
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '');
    const storagePath = `itsm/problems/${problemId}/${randomUUID()}-${safeBaseName || 'attachment'}`;
    const absolutePath = this.resolveUploadPath(storagePath);

    await mkdir(dirname(absolutePath), { recursive: true });
    await writeFile(absolutePath, file.buffer);

    return storagePath;
  }

  private resolveUploadPath(storagePath: string): string {
    const uploadsRoot = getUploadsRoot();
    const normalizedStoragePath = storagePath.replace(/^\/+/, '');
    const absolutePath = resolve(uploadsRoot, normalizedStoragePath);
    const root = resolve(uploadsRoot);
    const rootWithSeparator = `${root}${sep}`;

    if (absolutePath !== root && !absolutePath.startsWith(rootWithSeparator)) {
      throw new BadRequestException('Caminho de upload invalido');
    }

    return absolutePath;
  }

  private buildAttachmentDownloadUrl(storagePath: string): string {
    return `/uploads/${storagePath.replace(/^\/+/, '')}`;
  }

  private mapAttachment(attachment: Record<string, any>): Record<string, unknown> {
    return {
      ...attachment,
      uploader: attachment.uploader
        ? { id: attachment.uploader.id, name: attachment.uploader.fullName, email: attachment.uploader.email }
        : null,
      downloadUrl: this.buildAttachmentDownloadUrl(attachment.storagePath)
    };
  }
}
