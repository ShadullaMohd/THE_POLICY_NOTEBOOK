import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export const dynamic = 'force-dynamic';

/**
 * Lightweight keepalive endpoint invoked by Vercel Cron (every 3 days) or external ping
 * so Supabase Free Tier PostgreSQL remains active without hitting the 7-day pause window.
 */
export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json({
      success: true,
      data: { alive: true, timestamp: new Date().toISOString() },
    });
  } catch (err) {
    console.error('[Keepalive] Database ping failed:', err);
    return NextResponse.json(
      { success: false, message: 'Database unreachable' },
      { status: 500 }
    );
  }
}
