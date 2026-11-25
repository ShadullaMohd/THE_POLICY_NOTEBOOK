import { NextRequest, NextResponse } from 'next/server';
import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { publishDueScheduledArticles } from '@/lib/scheduler';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    await publishDueScheduledArticles();

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    const articleScope = !isPrivileged && user.authorId ? { authorId: user.authorId } : {};

    const [
      totalArticles,
      publishedArticles,
      draftArticles,
      reviewArticles,
      totalAuthors,
      totalSubscribers,
    ] = await Promise.all([
      prisma.article.count({ where: articleScope }),
      prisma.article.count({ where: { ...articleScope, status: ArticleStatus.PUBLISHED } }),
      prisma.article.count({ where: { ...articleScope, status: ArticleStatus.DRAFT } }),
      prisma.article.count({ where: { ...articleScope, status: ArticleStatus.UNDER_REVIEW } }),
      prisma.author.count({ where: { isActive: true } }),
      prisma.newsletterSubscriber.count({ where: { isActive: true } }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        totalArticles,
        publishedArticles,
        draftArticles,
        reviewArticles,
        totalAuthors,
        totalSubscribers,
      },
    });
  } catch (err) {
    console.error('Dashboard stats error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load dashboard statistics.' },
      { status: 500 }
    );
  }
}
