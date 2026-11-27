import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    const designatedAdminEmail = (
      process.env.ADMIN_EMAIL || 'itskoushik007@gmail.com'
    )
      .toLowerCase()
      .trim();
    return NextResponse.json({
      success: true,
      data: {
        needsSetup: adminCount === 0,
        designatedAdminEmail: adminCount === 0 ? designatedAdminEmail : undefined,
      },
    });
  } catch (err) {
    console.error('Setup status error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to check setup status' },
      { status: 500 }
    );
  }
}
