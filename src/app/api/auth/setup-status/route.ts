import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const count = await prisma.user.count();
    return NextResponse.json({
      success: true,
      data: { needsSetup: count === 0 },
    });
  } catch (err) {
    console.error('Setup status error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to check setup status' },
      { status: 500 }
    );
  }
}
