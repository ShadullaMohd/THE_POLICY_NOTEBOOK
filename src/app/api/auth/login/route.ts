import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';
import { setAuthCookiesOnResponse, signAccessToken, signRefreshToken } from '@/lib/auth';
import { recordAuditLog } from '@/lib/audit';

const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Invalid credentials' },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase().trim() },
      include: { author: true },
    });

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, message: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    if (!isMultiRoleWorkflowEnabled() && user.role !== 'ADMIN' && user.role !== 'READER') {
      return NextResponse.json(
        {
          success: false,
          message: 'Staff contributor login is disabled while single-admin workflow mode is active.',
        },
        { status: 403 }
      );
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { success: false, message: 'Invalid email or password.' },
        { status: 401 }
      );
    }

    const authUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      authorId: user.author?.id ?? null,
    };

    const token = signAccessToken(authUser);
    const refreshToken = signRefreshToken({ id: user.id });

    await recordAuditLog({
      userId: user.id,
      action: 'login',
      entityType: 'user',
      entityId: user.id,
    });

    const res = NextResponse.json({
      success: true,
      data: {
        token,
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
    setAuthCookiesOnResponse(res, token, refreshToken);
    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ success: false, message: 'Authentication error.' }, { status: 500 });
  }
}
