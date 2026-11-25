import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json(
        { success: false, message: 'You do not have permission to edit articles.' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        author: true,
        category: true,
        tags: { include: { tag: true } },
        references: { orderBy: { sortOrder: 'asc' } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: {
            reviewer: {
              select: { id: true, email: true, role: true, author: { select: { name: true } } },
            },
          },
        },
      },
    });

    if (!article) {
      return NextResponse.json({ success: false, message: 'Article not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && article.authorId !== user.authorId) {
      return NextResponse.json(
        { success: false, message: 'Not authorized to edit this article.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ success: true, data: article });
  } catch (err) {
    console.error('Get article by ID error:', err);
    return NextResponse.json({ success: false, message: 'Failed to load article.' }, { status: 500 });
  }
}
