import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest } from '@/lib/auth';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const authUser = await getAuthUserFromRequest(req);
    if (!authUser) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: authUser.id },
      include: { author: true },
    });

    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found.' }, { status: 404 });
    }

    if (!isMultiRoleWorkflowEnabled() && user.role !== 'ADMIN' && user.role !== 'READER') {
      return NextResponse.json(
        { success: false, message: 'Account role inactive in current workflow mode.' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        role: user.role,
        isActive: user.isActive,
        author: user.author,
      },
    });
  } catch (err) {
    console.error('Get me error:', err);
    return NextResponse.json({ success: false, message: 'Failed to load profile.' }, { status: 500 });
  }
}
