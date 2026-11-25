import { NextRequest, NextResponse } from 'next/server';
import { ArticleStatus } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';
import { sanitizePlainText } from '@/lib/helpers';

const commentSchema = z.object({
  content: z.string().trim().min(2, 'Comment cannot be empty').max(2000, 'Comment is too long'),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (isMultiRoleWorkflowEnabled()) {
      return NextResponse.json(
        { success: false, message: 'Reader comments are disabled in multi-role newsroom mode.' },
        { status: 403 }
      );
    }

    const raw = await req.json();
    const parsed = commentSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { slug } = await context.params;
    const article = await prisma.article.findUnique({
      where: { slug },
      select: { id: true, status: true },
    });

    if (!article || article.status !== ArticleStatus.PUBLISHED) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const cleanContent = sanitizePlainText(parsed.data.content);
    if (cleanContent.length < 2) {
      return NextResponse.json({ success: false, message: 'Comment cannot be empty.' }, { status: 400 });
    }

    const created = await prisma.articleComment.create({
      data: {
        articleId: article.id,
        userId: user.id,
        content: cleanContent,
      },
      include: {
        user: {
          select: {
            id: true,
            displayName: true,
            role: true,
            author: { select: { name: true, avatarUrl: true } },
          },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: {
          id: created.id,
          content: created.content,
          createdAt: created.createdAt,
          userId: created.userId,
          authorName: created.user.author?.name || created.user.displayName || 'Reader',
          authorAvatar: created.user.author?.avatarUrl || null,
          authorRole: created.user.role,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create comment error:', err);
    return NextResponse.json({ success: false, message: 'Failed to post comment.' }, { status: 500 });
  }
}
