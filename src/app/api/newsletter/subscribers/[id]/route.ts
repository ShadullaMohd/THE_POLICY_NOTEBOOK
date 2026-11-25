import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.newsletterSubscriber.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Subscriber not found.' }, { status: 404 });
    }

    await prisma.newsletterSubscriber.delete({ where: { id } });
    await recordAuditLog({
      userId: user.id,
      action: 'delete',
      entityType: 'newsletter_subscriber',
      entityId: id,
      details: { email: existing.email },
    });

    return NextResponse.json({ success: true, data: null, message: 'Subscriber removed.' });
  } catch (err) {
    console.error('Delete subscriber error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to remove subscriber.' },
      { status: 500 }
    );
  }
}
