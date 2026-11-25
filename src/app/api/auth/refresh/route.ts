import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import prisma from '@/lib/prisma';
import {
  getJwtRefreshSecret,
  setAuthCookiesOnResponse,
  signAccessToken,
  signRefreshToken,
} from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    let refreshToken = req.cookies.get('policynotebook_refresh')?.value;
    if (!refreshToken) {
      try {
        const body = await req.json();
        refreshToken = body?.refreshToken;
      } catch {
        // empty body
      }
    }

    if (!refreshToken) {
      return NextResponse.json({ success: false, message: 'Refresh token missing.' }, { status: 401 });
    }

    const decoded = jwt.verify(refreshToken, getJwtRefreshSecret()) as { id: string };
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { author: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ success: false, message: 'Invalid session.' }, { status: 401 });
    }

    const authUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      authorId: user.author?.id ?? null,
    };

    const newToken = signAccessToken(authUser);
    const newRefresh = signRefreshToken({ id: user.id });

    const res = NextResponse.json({
      success: true,
      data: {
        token: newToken,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.displayName,
          role: user.role,
          isActive: user.isActive,
          author: user.author,
        },
      },
    });
    setAuthCookiesOnResponse(res, newToken, newRefresh);
    return res;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Session expired. Please login again.' },
      { status: 401 }
    );
  }
}
