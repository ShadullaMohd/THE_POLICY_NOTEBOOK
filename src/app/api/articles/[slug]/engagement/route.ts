import { NextRequest, NextResponse } from 'next/server';
import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const user = await getAuthUserFromRequest(req);

    const article = await prisma.article.findUnique({
      where: { slug },
      select: { id: true, status: true },
    });

    if (!article || article.status !== ArticleStatus.PUBLISHED) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const [likeCount, userLike, comments] = await Promise.all([
      prisma.articleLike.count({ where: { articleId: article.id } }),
      user
        ? prisma.articleLike.findUnique({
            where: { articleId_userId: { articleId: article.id, userId: user.id } },
            select: { id: true },
          })
        : Promise.resolve(null),
      prisma.articleComment.findMany({
        where: { articleId: article.id },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          content: true,
          createdAt: true,
          userId: true,
          user: {
            select: {
              id: true,
              displayName: true,
              role: true,
              author: { select: { name: true, avatarUrl: true } },
            },
          },
        },
      }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        likeCount,
        hasLiked: Boolean(userLike),
        comments: comments.map((c) => ({
          id: c.id,
          content: c.content,
          createdAt: c.createdAt,
          userId: c.userId,
          authorName: c.user.author?.name || c.user.displayName || 'Reader',
          authorAvatar: c.user.author?.avatarUrl || null,
          authorRole: c.user.role,
        })),
      },
    });
  } catch (err) {
    console.error('Load engagement error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load comments and likes.' },
      { status: 500 }
    );
  }
}
