import { NextRequest, NextResponse } from 'next/server';
import { ArticleFormat, ArticleStatus } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole, isCmsStaffUser } from '@/lib/auth';
import { publishDueScheduledArticles } from '@/lib/scheduler';
import {
  calculateReadingTime,
  calculateWordCount,
  generateExcerpt,
  generateSlug,
  sanitizeContent,
  sanitizePlainText,
} from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';
import { invalidateContentCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';

const referenceSchema = z.object({
  title: z.string().min(1).max(500),
  url: z.string().url().optional().or(z.literal('')),
  source: z.string().max(250).optional().or(z.literal('')),
  accessedAt: z.string().optional().or(z.literal('')),
});

const articleUpdateSchema = z.object({
  title: z.string().min(3).max(300).optional(),
  subtitle: z.string().max(500).optional().nullable(),
  slug: z.string().max(300).optional(),
  content: z.string().min(1).optional(),
  excerpt: z.string().max(1000).optional().nullable(),
  featuredImage: z.string().max(1000).optional().nullable(),
  imageCaption: z.string().max(500).optional().nullable(),
  categoryId: z.string().uuid().optional(),
  authorId: z.string().uuid().optional(),
  format: z.nativeEnum(ArticleFormat).optional(),
  status: z.nativeEnum(ArticleStatus).optional(),
  abstract: z.string().max(5000).optional().nullable(),
  researchQuestion: z.string().max(3000).optional().nullable(),
  methodology: z.string().max(5000).optional().nullable(),
  policyImplications: z.string().max(5000).optional().nullable(),
  seoTitle: z.string().max(160).optional().nullable(),
  seoDescription: z.string().max(320).optional().nullable(),
  canonicalUrl: z.string().max(500).optional().nullable(),
  tagIds: z.array(z.string().uuid()).optional(),
  references: z.array(referenceSchema).optional(),
  isFeatured: z.boolean().optional(),
  isTrending: z.boolean().optional(),
  publishedAt: z.string().optional().nullable(),
  scheduledAt: z.string().optional().nullable(),
  researchTopicId: z.string().uuid().optional().nullable(),
});

async function ensureUniqueSlug(baseTitleOrSlug: string, excludeId: string): Promise<string> {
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

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    await publishDueScheduledArticles();
    const { slug } = await context.params;
    const isPreview = req.nextUrl.searchParams.get('preview') === 'true';
    const user = await getAuthUserFromRequest(req);

    const article = await prisma.article.findUnique({
      where: { slug },
      include: {
        author: true,
        category: true,
        tags: { include: { tag: true } },
        references: { orderBy: { sortOrder: 'asc' } },
        images: { orderBy: { sortOrder: 'asc' } },
      },
    });

    if (!article) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const isPublished =
      article.status === ArticleStatus.PUBLISHED &&
      (!article.publishedAt || article.publishedAt <= new Date());

    if (!isPublished) {
      const canPreview =
        user &&
        isCmsStaffUser(user.role) &&
        (user.role === 'ADMIN' || user.role === 'EDITOR' || user.authorId === article.authorId);

      if (!canPreview) {
        return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
      }
    } else if (!isPreview) {
      prisma.article
        .update({
          where: { id: article.id },
          data: { viewCount: { increment: 1 } },
        })
        .catch(() => {});
    }

    return NextResponse.json({ success: true, data: article });
  } catch (err) {
    console.error('Get article error:', err);
    return NextResponse.json({ success: false, message: 'Failed to load article.' }, { status: 500 });
  }
}

// PUT /api/articles/[id] — Update article by UUID (segment param is named slug in Next App Router)
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { slug: id } = await context.params;
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && existing.authorId !== user.authorId) {
      return NextResponse.json(
        { success: false, message: 'Not authorized to modify this article.' },
        { status: 403 }
      );
    }

    const raw = await req.json();
    const parsed = articleUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const sanitizedContent =
      body.content !== undefined ? sanitizeContent(body.content) : existing.content;
    const wordCount = calculateWordCount(sanitizedContent);
    const readingTime = calculateReadingTime(sanitizedContent);

    const nextSlug =
      body.slug && body.slug !== existing.slug
        ? await ensureUniqueSlug(body.slug, existing.id)
        : existing.slug;

    let targetStatus = body.status ?? existing.status;
    if (
      !isPrivileged &&
      (targetStatus === 'PUBLISHED' || targetStatus === 'APPROVED' || targetStatus === 'SCHEDULED')
    ) {
      targetStatus = existing.status === 'PUBLISHED' ? 'PUBLISHED' : ArticleStatus.UNDER_REVIEW;
    }

    let publishedAt = existing.publishedAt;
    if (body.publishedAt !== undefined) {
      publishedAt = body.publishedAt ? new Date(body.publishedAt) : null;
    }
    if (targetStatus === ArticleStatus.PUBLISHED && !publishedAt) {
      publishedAt = new Date();
    }

    const scheduledAt =
      body.scheduledAt !== undefined
        ? body.scheduledAt
          ? new Date(body.scheduledAt)
          : null
        : existing.scheduledAt;

    const updated = await prisma.$transaction(async (tx) => {
      if (body.tagIds !== undefined) {
        await tx.articleTag.deleteMany({ where: { articleId: id } });
        if (body.tagIds.length > 0) {
          await tx.articleTag.createMany({
            data: body.tagIds.map((tagId) => ({ articleId: id, tagId })),
          });
        }
      }

      if (body.references !== undefined) {
        await tx.articleReference.deleteMany({ where: { articleId: id } });
        if (body.references.length > 0) {
          await tx.articleReference.createMany({
            data: body.references.map((ref, idx) => ({
              articleId: id,
              title: sanitizePlainText(ref.title),
              url: ref.url || null,
              source: ref.source ? sanitizePlainText(ref.source) : null,
              accessedAt: ref.accessedAt ? new Date(ref.accessedAt) : null,
              sortOrder: idx,
            })),
          });
        }
      }

      return tx.article.update({
        where: { id },
        data: {
          title: body.title !== undefined ? sanitizePlainText(body.title) : existing.title,
          subtitle:
            body.subtitle !== undefined
              ? body.subtitle
                ? sanitizePlainText(body.subtitle)
                : null
              : existing.subtitle,
          slug: nextSlug,
          content: sanitizedContent,
          excerpt:
            body.excerpt !== undefined
              ? body.excerpt?.trim() || generateExcerpt(sanitizedContent)
              : existing.excerpt,
          featuredImage:
            body.featuredImage !== undefined ? body.featuredImage || null : existing.featuredImage,
          imageCaption:
            body.imageCaption !== undefined
              ? body.imageCaption
                ? sanitizePlainText(body.imageCaption)
                : null
              : existing.imageCaption,
          categoryId: body.categoryId ?? existing.categoryId,
          authorId: isPrivileged && body.authorId ? body.authorId : existing.authorId,
          format: body.format ?? existing.format,
          status: targetStatus,
          abstract: body.abstract !== undefined ? body.abstract?.trim() || null : existing.abstract,
          researchQuestion:
            body.researchQuestion !== undefined
              ? body.researchQuestion?.trim() || null
              : existing.researchQuestion,
          methodology:
            body.methodology !== undefined
              ? body.methodology?.trim() || null
              : existing.methodology,
          policyImplications:
            body.policyImplications !== undefined
              ? body.policyImplications?.trim() || null
              : existing.policyImplications,
          seoTitle:
            body.seoTitle !== undefined
              ? body.seoTitle
                ? sanitizePlainText(body.seoTitle)
                : null
              : existing.seoTitle,
          seoDescription:
            body.seoDescription !== undefined
              ? body.seoDescription
                ? sanitizePlainText(body.seoDescription)
                : null
              : existing.seoDescription,
          canonicalUrl:
            body.canonicalUrl !== undefined
              ? body.canonicalUrl?.trim() || null
              : existing.canonicalUrl,
          readingTime,
          wordCount,
          isFeatured:
            isPrivileged && body.isFeatured !== undefined ? body.isFeatured : existing.isFeatured,
          isTrending:
            isPrivileged && body.isTrending !== undefined ? body.isTrending : existing.isTrending,
          publishedAt,
          scheduledAt,
          lastEditedAt: new Date(),
          researchTopicId:
            body.researchTopicId !== undefined
              ? body.researchTopicId || null
              : existing.researchTopicId,
        },
        include: {
          author: true,
          category: true,
          tags: { include: { tag: true } },
          references: { orderBy: { sortOrder: 'asc' } },
        },
      });
    });

    await recordAuditLog({
      userId: user.id,
      action: 'update',
      entityType: 'article',
      entityId: updated.id,
      details: { title: updated.title, status: updated.status },
    });

    invalidateContentCache([
      '/search',
      `/article/${updated.slug}`,
      `/category/${updated.category.slug}`,
    ]);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update article error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to update article.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { slug: id } = await context.params;
    const permanent = req.nextUrl.searchParams.get('permanent') === 'true';

    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    if (permanent && user.role === 'ADMIN') {
      await prisma.article.delete({ where: { id } });
      await recordAuditLog({
        userId: user.id,
        action: 'delete',
        entityType: 'article',
        entityId: id,
        details: { title: existing.title, permanent: true },
      });
      invalidateContentCache(['/search', `/article/${existing.slug}`]);
      return NextResponse.json({
        success: true,
        data: null,
        message: 'Article permanently deleted.',
      });
    }

    const archived = await prisma.article.update({
      where: { id },
      data: { status: ArticleStatus.ARCHIVED, isFeatured: false, isTrending: false },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'archive',
      entityType: 'article',
      entityId: id,
      details: { title: existing.title },
    });

    invalidateContentCache(['/search', `/article/${existing.slug}`]);
    return NextResponse.json({ success: true, data: archived, message: 'Article archived.' });
  } catch (err) {
    console.error('Delete article error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to archive/delete article.' },
      { status: 500 }
    );
  }
}
