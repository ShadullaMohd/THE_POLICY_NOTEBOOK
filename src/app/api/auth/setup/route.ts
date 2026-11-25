import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { setAuthCookiesOnResponse, signAccessToken, signRefreshToken } from '@/lib/auth';
import { generateSlug } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';

const setupSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Valid email is required'),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  designation: z.string().max(150).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const existingCount = await prisma.user.count();
    if (existingCount > 0) {
      return NextResponse.json(
        { success: false, message: 'Initial setup has already been completed. Please sign in.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { name, email, password, designation } = parsed.data;
    const passwordHash = await bcrypt.hash(password, 12);
    const baseSlug = generateSlug(name) || 'editor';

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase().trim(),
        passwordHash,
        role: 'ADMIN',
        isActive: true,
        author: {
          create: {
            name: name.trim(),
            slug: baseSlug,
            designation: designation?.trim() || 'Founding Editor',
            shortBio: 'Founding Editor at The Policy Notebook.',
            isActive: true,
          },
        },
      },
      include: { author: true },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'create',
      entityType: 'user',
      entityId: user.id,
      details: { event: 'initial_admin_setup', email: user.email },
    });

    const authUser = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      role: user.role,
      authorId: user.author?.id ?? null,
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
            author: user.author,
          },
        },
        message: 'Founder admin account created successfully.',
      },
      { status: 201 }
    );
    setAuthCookiesOnResponse(res, token, refreshToken);
    return res;
  } catch (err) {
    console.error('Setup error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to create admin account' },
      { status: 500 }
    );
  }
}
