import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ slug: string; commentId: string }> }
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

    const { commentId } = await context.params;
    const existing = await prisma.articleComment.findUnique({ where: { id: commentId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Comment not found.' }, { status: 404 });
    }

    if (existing.userId !== user.id && user.role !== 'ADMIN') {
      return NextResponse.json(
        { success: false, message: 'You are not allowed to delete this comment.' },
        { status: 403 }
      );
    }

    await prisma.articleComment.delete({ where: { id: commentId } });
    return NextResponse.json({ success: true, data: null, message: 'Comment deleted.' });
  } catch (err) {
    console.error('Delete comment error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to delete comment.' },
      { status: 500 }
    );
  }
}
