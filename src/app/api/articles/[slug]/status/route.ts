import { NextRequest, NextResponse } from 'next/server';
import { ArticleStatus } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';
import { invalidateContentCache } from '@/lib/cache';

const statusChangeSchema = z.object({
  status: z.nativeEnum(ArticleStatus),
  scheduledAt: z.string().optional().nullable(),
  publishedAt: z.string().optional().nullable(),
  comments: z.string().max(2000).optional().nullable(),
});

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
    const raw = await req.json();
    const parsed = statusChangeSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { status, scheduledAt, publishedAt, comments } = parsed.data;
    const existing = await prisma.article.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged) {
      if (existing.authorId !== user.authorId) {
        return NextResponse.json(
          { success: false, message: 'Not authorized for this article.' },
          { status: 403 }
        );
      }
      if (status !== 'DRAFT' && status !== 'UNDER_REVIEW') {
        return NextResponse.json(
          {
            success: false,
            message: 'Only editors and administrators can approve, schedule, publish, or archive articles.',
          },
          { status: 403 }
        );
      }
    }

    if (status === 'SCHEDULED' && !scheduledAt && !existing.scheduledAt) {
      return NextResponse.json(
        { success: false, message: 'A scheduled publication date and time is required.' },
        { status: 400 }
      );
    }

    const nextPublishedAt =
      status === 'PUBLISHED'
        ? publishedAt
          ? new Date(publishedAt)
          : existing.publishedAt || new Date()
        : existing.publishedAt;

    const nextScheduledAt =
      status === 'SCHEDULED'
        ? new Date(scheduledAt || existing.scheduledAt!)
        : status === 'PUBLISHED'
          ? null
          : existing.scheduledAt;

    const updated = await prisma.$transaction(async (tx) => {
      if (isPrivileged && (comments || existing.status === 'UNDER_REVIEW')) {
        const reviewDecision =
          status === 'APPROVED' || status === 'PUBLISHED'
            ? 'approved'
            : status === 'DRAFT' && existing.status === 'UNDER_REVIEW'
              ? 'revision_requested'
              : status.toLowerCase();

        await tx.editorialReview.create({
          data: {
            articleId: id,
            reviewerId: user.id,
            status: reviewDecision,
            comments: comments || null,
          },
        });
      }

      return tx.article.update({
        where: { id },
        data: {
          status,
          publishedAt: nextPublishedAt,
          scheduledAt: nextScheduledAt,
          lastEditedAt: new Date(),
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
      action: status === 'PUBLISHED' ? 'publish' : status === 'ARCHIVED' ? 'archive' : 'status_change',
      entityType: 'article',
      entityId: id,
      details: { from: existing.status, to: status, comments },
    });

    invalidateContentCache([
      '/search',
      `/article/${updated.slug}`,
      `/category/${updated.category.slug}`,
    ]);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Status change error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to update article status.' },
      { status: 500 }
    );
  }
}
