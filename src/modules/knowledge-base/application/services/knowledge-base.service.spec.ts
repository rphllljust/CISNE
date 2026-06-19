import { Test } from '@nestjs/testing';
import { KnowledgeArticleStatus } from '@prisma/client';

import { PrismaService } from '../../../../infrastructure/prisma/prisma.service';
import {
  createAuditServiceMock,
  createPrismaServiceMock,
  createTestActor
} from '../../../../test/service-test-kit';
import { AuditService } from '../../../audit/application/services/audit.service';

import { KnowledgeBaseService } from './knowledge-base.service';

describe('KnowledgeBaseService', () => {
  let service: KnowledgeBaseService;

  const prismaMock: any = createPrismaServiceMock();
  const auditServiceMock = createAuditServiceMock();

  beforeEach(async () => {
    jest.clearAllMocks();

    prismaMock.knowledgeArticle = {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn()
    };
    prismaMock.$transaction.mockResolvedValue([]);

    prismaMock.knowledgeArticle.findUnique.mockResolvedValue(null);
    prismaMock.knowledgeArticle.create.mockResolvedValue({
      id: 'article-1',
      title: 'Como usar o portal',
      slug: 'como-usar-o-portal',
      status: KnowledgeArticleStatus.DRAFT
    });
    prismaMock.knowledgeArticle.findFirst.mockResolvedValue({
      id: 'article-1',
      title: 'Como usar o portal',
      slug: 'como-usar-o-portal',
      status: KnowledgeArticleStatus.DRAFT,
      deletedAt: null
    });
    prismaMock.knowledgeArticle.update.mockResolvedValue({
      id: 'article-1',
      status: KnowledgeArticleStatus.PUBLISHED,
      reviewerId: 'reviewer-1'
    });

    const module = await Test.createTestingModule({
      providers: [
        KnowledgeBaseService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: AuditService, useValue: auditServiceMock }
      ]
    }).compile();

    service = module.get(KnowledgeBaseService);
  });

  it('deve criar artigo com slug gerado automaticamente', async () => {
    const result = await service.create(
      {
        title: 'Como usar o portal',
        content: 'Conteudo',
        status: KnowledgeArticleStatus.DRAFT
      } as any,
      createTestActor({ sub: 'author-1' })
    );

    expect(result).toEqual(expect.objectContaining({ id: 'article-1' }));
    expect(prismaMock.knowledgeArticle.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          slug: 'como-usar-o-portal',
          authorId: 'author-1'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'KNOWLEDGE_ARTICLE_CREATED',
        resource: 'knowledge_article',
        resourceId: 'article-1'
      })
    );
  });

  it('deve listar artigos com filtro publicado', async () => {
    prismaMock.knowledgeArticle.findMany.mockResolvedValue([{ id: 'article-1' }]);
    prismaMock.knowledgeArticle.count.mockResolvedValue(1);
    prismaMock.$transaction.mockResolvedValue([[{ id: 'article-1' }], 1]);

    const result = await service.findAll({
      page: 1,
      limit: 10,
      publishedOnly: true,
      search: 'portal'
    } as any);

    expect(result.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1
    });
    expect(prismaMock.knowledgeArticle.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: KnowledgeArticleStatus.PUBLISHED,
          OR: expect.any(Array)
        })
      })
    );
  });

  it('deve publicar artigo e definir revisor padrao', async () => {
    const result = await service.publish(
      'article-1',
      {} as any,
      createTestActor({ sub: 'author-1' })
    );

    expect(result).toEqual(expect.objectContaining({ id: 'article-1' }));
    expect(prismaMock.knowledgeArticle.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'article-1' },
        data: expect.objectContaining({
          status: KnowledgeArticleStatus.PUBLISHED,
          reviewerId: 'author-1'
        })
      })
    );
    expect(auditServiceMock.register).toHaveBeenCalledWith(
      expect.objectContaining({
        action: 'KNOWLEDGE_ARTICLE_PUBLISHED',
        resourceId: 'article-1'
      })
    );
  });
});
