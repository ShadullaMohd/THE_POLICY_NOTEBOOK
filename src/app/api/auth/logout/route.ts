import { NextResponse } from 'next/server';
import { clearAuthCookiesOnResponse } from '@/lib/auth';

export async function POST() {
  const res = NextResponse.json({
    success: true,
    data: null,
    message: 'Logged out successfully.',
  });
  clearAuthCookiesOnResponse(res);
  return res;
}
