import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';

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

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    const where = !isPrivileged && user.authorId ? { authorId: user.authorId } : {};

    const recent = await prisma.article.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      take: 10,
      select: {
        id: true,
        title: true,
        slug: true,
        format: true,
        status: true,
        viewCount: true,
        publishedAt: true,
        updatedAt: true,
        createdAt: true,
        author: { select: { id: true, name: true, slug: true } },
        category: { select: { id: true, name: true, slug: true } },
      },
    });

    return NextResponse.json({ success: true, data: recent });
  } catch (err) {
    console.error('Dashboard recent error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load recent articles.' },
      { status: 500 }
    );
  }
}
