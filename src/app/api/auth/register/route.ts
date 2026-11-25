import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';
import { sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';
import { setAuthCookiesOnResponse, signAccessToken, signRefreshToken } from '@/lib/auth';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export async function POST(req: NextRequest) {
  try {
    if (isMultiRoleWorkflowEnabled()) {
      return NextResponse.json(
        {
          success: false,
          message: 'Public reader registration is disabled when multi-role newsroom workflow is active.',
        },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase().trim();
    const displayName = sanitizePlainText(parsed.data.name);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { success: false, message: 'An account with this email address already exists.' },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.data.password, 12);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        displayName,
        role: 'READER',
        isActive: true,
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'register',
      entityType: 'user',
      entityId: user.id,
      details: { email: user.email, role: 'READER' },
    });

    const authUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      authorId: null,
    };

    const token = signAccessToken(authUser);
    const refreshToken = signRefreshToken({ id: user.id });

    const res = NextResponse.json(
      {
        success: true,
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            displayName: user.displayName,
            role: user.role,
            isActive: user.isActive,
            author: null,
          },
        },
        message: 'Account created successfully.',
      },
      { status: 201 }
    );
    setAuthCookiesOnResponse(res, token, refreshToken);
    return res;
  } catch (err) {
    console.error('Register error:', err);
    return NextResponse.json({ success: false, message: 'Registration failed.' }, { status: 500 });
  }
}
