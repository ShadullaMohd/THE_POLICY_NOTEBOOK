import { NextRequest, NextResponse } from 'next/server';
import { ArticleFormat, ArticleStatus, Prisma } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole, isCmsStaffUser } from '@/lib/auth';
import { publishDueScheduledArticles } from '@/lib/scheduler';
import { queryPublishedArticles, summarySelect } from '@/lib/queries';
import { invalidateContentCache } from '@/lib/cache';
import {
  calculateReadingTime,
  calculateWordCount,
  generateExcerpt,
  generateSlug,
  sanitizeContent,
  sanitizePlainText,
} from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

const referenceSchema = z.object({
  title: z.string().min(1, 'Reference title is required').max(500),
  url: z.string().url('Invalid reference URL').optional().or(z.literal('')),
  source: z.string().max(250).optional().or(z.literal('')),
  accessedAt: z.string().optional().or(z.literal('')),
});

const articleCreateSchema = z.object({
  title: z.string().min(3, 'Headline must be at least 3 characters').max(300),
  subtitle: z.string().max(500).optional().nullable(),
  slug: z.string().max(300).optional(),
  content: z.string().min(1, 'Article body cannot be empty'),
  excerpt: z.string().max(1000).optional().nullable(),
  featuredImage: z.string().max(1000).optional().nullable(),
  imageCaption: z.string().max(500).optional().nullable(),
  categoryId: z.string().uuid('Valid category ID is required'),
  authorId: z.string().uuid('Valid author ID is required').optional(),
  format: z.nativeEnum(ArticleFormat).default('NEWS'),
  status: z.nativeEnum(ArticleStatus).default('DRAFT'),
  abstract: z.string().max(5000).optional().nullable(),
  researchQuestion: z.string().max(3000).optional().nullable(),
  methodology: z.string().max(5000).optional().nullable(),
  policyImplications: z.string().max(5000).optional().nullable(),
  seoTitle: z.string().max(160).optional().nullable(),
  seoDescription: z.string().max(320).optional().nullable(),
  canonicalUrl: z.string().max(500).optional().nullable(),
  tagIds: z.array(z.string().uuid()).optional().default([]),
  references: z.array(referenceSchema).optional().default([]),
  isFeatured: z.boolean().optional().default(false),
  isTrending: z.boolean().optional().default(false),
  publishedAt: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  researchTopicId: z.string().uuid().optional().nullable(),
});

async function ensureUniqueSlug(baseTitleOrSlug: string, excludeId?: string): Promise<string> {
  const base = generateSlug(baseTitleOrSlug) || `article-${Date.now()}`;
  let candidate = base;
  let counter = 1;

  while (true) {
    const existing = await prisma.article.findUnique({
      where: { slug: candidate },
      select: { id: true },
    });
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${base}-${counter}`;
    counter++;
  }
}

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;

    const category = sp.get('category') || undefined;
    const tag = sp.get('tag') || undefined;
    const author = sp.get('author') || undefined;
    const format = sp.get('format') || undefined;
    const search = sp.get('search') || undefined;
    const featured = sp.get('featured') || undefined;
    const trending = sp.get('trending') || undefined;
    const status = sp.get('status') || undefined;
    const sortParam = sp.get('sort') || 'latest';
    const sort: 'latest' | 'trending' | 'oldest' =
      sortParam === 'trending' || sortParam === 'oldest' ? sortParam : 'latest';
    const includeAll = sp.get('includeAll') || undefined;
    const pageNum = Math.max(1, parseInt(sp.get('page') || '1', 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(sp.get('pageSize') || '12', 10) || 12));

    // Fast cached path for public queries
    if (includeAll !== 'true' && !status) {
      const data = await queryPublishedArticles({
        category,
        tag,
        author,
        format,
        search,
        featured: featured === 'true',
        trending: trending === 'true',
        sort,
        page: pageNum,
        pageSize: limitNum,
      });
      return NextResponse.json({ success: true, data });
    }

    await publishDueScheduledArticles();
    const user = await getAuthUserFromRequest(req);
    const skip = (pageNum - 1) * limitNum;

    const where: Prisma.ArticleWhereInput = {};
    const isAdminOrEditor = user && (user.role === 'ADMIN' || user.role === 'EDITOR');
    const isStaff = isCmsStaffUser(user?.role);

    if (includeAll === 'true' && isStaff) {
      if (status && Object.values(ArticleStatus).includes(status as ArticleStatus)) {
        where.status = status as ArticleStatus;
      }
      if (!isAdminOrEditor && user?.authorId) {
        where.authorId = user.authorId;
      }
    } else if (
      status &&
      isAdminOrEditor &&
      Object.values(ArticleStatus).includes(status as ArticleStatus)
    ) {
      where.status = status as ArticleStatus;
    } else {
      where.status = ArticleStatus.PUBLISHED;
      where.publishedAt = { lte: new Date() };
    }

    if (category) {
      const slugs = category.split(',').map((s) => s.trim()).filter(Boolean);
      where.category = slugs.length > 1 ? { slug: { in: slugs } } : { slug: slugs[0] };
    }

    if (tag) {
      where.tags = { some: { tag: { slug: tag.trim() } } };
    }

    if (author) {
      where.author = { slug: author.trim() };
    }

    if (format && Object.values(ArticleFormat).includes(format.toUpperCase() as ArticleFormat)) {
      where.format = format.toUpperCase() as ArticleFormat;
    }

    if (featured === 'true') where.isFeatured = true;
    if (trending === 'true') where.isTrending = true;

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { subtitle: { contains: q, mode: 'insensitive' } },
        { excerpt: { contains: q, mode: 'insensitive' } },
        { content: { contains: q, mode: 'insensitive' } },
        { abstract: { contains: q, mode: 'insensitive' } },
        { author: { name: { contains: q, mode: 'insensitive' } } },
        { tags: { some: { tag: { name: { contains: q, mode: 'insensitive' } } } } },
      ];
    }

    let orderBy: Prisma.ArticleOrderByWithRelationInput[] = [
      { publishedAt: 'desc' },
      { createdAt: 'desc' },
    ];

    if (sort === 'trending') {
      orderBy = [{ isTrending: 'desc' }, { viewCount: 'desc' }, { publishedAt: 'desc' }];
    } else if (sort === 'oldest') {
      orderBy = [{ publishedAt: 'asc' }, { createdAt: 'asc' }];
    } else if (includeAll === 'true') {
      orderBy = [{ updatedAt: 'desc' }];
    }

    const [items, total] = await Promise.all([
      prisma.article.findMany({
        where,
        select: summarySelect,
        orderBy,
        skip,
        take: limitNum,
      }),
      prisma.article.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        items,
        total,
        page: pageNum,
        pageSize: limitNum,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    });
  } catch (err) {
    console.error('List articles error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load articles.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json(
        { success: false, message: 'You do not have permission to create articles.' },
        { status: 403 }
      );
    }

    const raw = await req.json();
    const parsed = articleCreateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.errors[0]?.message || 'Validation failed',
        },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';

    let authorId = user.authorId;
    if (isPrivileged && body.authorId) {
      authorId = body.authorId;
    }
    if (!authorId) {
      return NextResponse.json(
        { success: false, message: 'No author profile associated with this account.' },
        { status: 400 }
      );
    }

    let targetStatus: ArticleStatus = body.status || ArticleStatus.DRAFT;
    if (
      !isPrivileged &&
      (targetStatus === 'PUBLISHED' || targetStatus === 'APPROVED' || targetStatus === 'SCHEDULED')
    ) {
      targetStatus = ArticleStatus.UNDER_REVIEW;
    }

    const sanitizedContent = sanitizeContent(body.content);
    const slug = await ensureUniqueSlug(body.slug || body.title);
    const wordCount = calculateWordCount(sanitizedContent);
    const readingTime = calculateReadingTime(sanitizedContent);
    const excerpt = body.excerpt?.trim() || generateExcerpt(sanitizedContent);

    const now = new Date();
    let publishedAt: Date | null = body.publishedAt ? new Date(body.publishedAt) : null;
    const scheduledAt: Date | null = body.scheduledAt ? new Date(body.scheduledAt) : null;
    if (targetStatus === ArticleStatus.PUBLISHED && !publishedAt) {
      publishedAt = now;
    }

    const article = await prisma.article.create({
      data: {
        title: sanitizePlainText(body.title),
        subtitle: body.subtitle ? sanitizePlainText(body.subtitle) : null,
        slug,
        content: sanitizedContent,
        excerpt,
        featuredImage: body.featuredImage || null,
        imageCaption: body.imageCaption ? sanitizePlainText(body.imageCaption) : null,
        authorId,
        categoryId: body.categoryId,
        format: body.format,
        status: targetStatus,
        abstract: body.abstract?.trim() || null,
        researchQuestion: body.researchQuestion?.trim() || null,
        methodology: body.methodology?.trim() || null,
        policyImplications: body.policyImplications?.trim() || null,
        seoTitle: body.seoTitle ? sanitizePlainText(body.seoTitle) : null,
        seoDescription: body.seoDescription ? sanitizePlainText(body.seoDescription) : null,
        canonicalUrl: body.canonicalUrl?.trim() || null,
        readingTime,
        wordCount,
        isFeatured: isPrivileged ? Boolean(body.isFeatured) : false,
        isTrending: isPrivileged ? Boolean(body.isTrending) : false,
        publishedAt,
        scheduledAt,
        lastEditedAt: now,
        researchTopicId: body.researchTopicId || null,
        tags: body.tagIds?.length
          ? { create: body.tagIds.map((tagId) => ({ tagId })) }
          : undefined,
        references: body.references?.length
          ? {
              create: body.references.map((ref, idx) => ({
                title: sanitizePlainText(ref.title),
                url: ref.url || null,
                source: ref.source ? sanitizePlainText(ref.source) : null,
                accessedAt: ref.accessedAt ? new Date(ref.accessedAt) : null,
                sortOrder: idx,
              })),
            }
          : undefined,
      },
      include: {
        author: true,
        category: true,
        tags: { include: { tag: true } },
        references: { orderBy: { sortOrder: 'asc' } },
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: targetStatus === 'PUBLISHED' ? 'publish' : 'create',
      entityType: 'article',
      entityId: article.id,
      details: { title: article.title, status: article.status, format: article.format },
    });

    invalidateContentCache([
      '/search',
      `/article/${article.slug}`,
      `/category/${article.category.slug}`,
    ]);
    return NextResponse.json({ success: true, data: article }, { status: 201 });
  } catch (err) {
    console.error('Create article error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to create article.' },
      { status: 500 }
    );
  }
}
