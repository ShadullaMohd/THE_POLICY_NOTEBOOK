import { NextRequest, NextResponse } from 'next/server';
import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';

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
        { success: false, message: 'Reader likes are disabled in multi-role newsroom mode.' },
        { status: 403 }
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

    const existing = await prisma.articleLike.findUnique({
      where: { articleId_userId: { articleId: article.id, userId: user.id } },
    });

    let liked = false;
    if (existing) {
      await prisma.articleLike.delete({ where: { id: existing.id } });
      liked = false;
    } else {
      await prisma.articleLike.create({ data: { articleId: article.id, userId: user.id } });
      liked = true;
    }

    const likeCount = await prisma.articleLike.count({ where: { articleId: article.id } });
    return NextResponse.json({ success: true, data: { liked, likeCount } });
  } catch (err) {
    console.error('Toggle like error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update like.' }, { status: 500 });
  }
}
