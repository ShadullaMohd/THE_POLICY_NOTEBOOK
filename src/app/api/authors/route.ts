import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { isMultiRoleWorkflowEnabled } from '@/lib/features';
import { generateSlug, sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';
import { invalidateContentCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';

const createAuthorSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.nativeEnum(UserRole).default('AUTHOR'),
  name: z.string().min(2).max(120),
  slug: z.string().max(120).optional(),
  designation: z.string().max(150).optional().nullable(),
  shortBio: z.string().max(400).optional().nullable(),
  bio: z.string().max(5000).optional().nullable(),
  avatarUrl: z.string().max(1000).optional().nullable(),
  twitter: z.string().max(255).optional().nullable(),
  linkedin: z.string().max(255).optional().nullable(),
  website: z.string().max(255).optional().nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    const includeInactive =
      req.nextUrl.searchParams.get('includeAll') === 'true' && user?.role === 'ADMIN';

    const authors = await prisma.author.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: { name: 'asc' },
      include: {
        user: { select: { id: true, email: true, role: true, isActive: true } },
        _count: {
          select: {
            articles: includeInactive ? true : { where: { status: 'PUBLISHED' } },
          },
        },
      },
    });
    return NextResponse.json({ success: true, data: authors });
  } catch (err) {
    console.error('List authors error:', err);
    return NextResponse.json({ success: false, message: 'Failed to load authors.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }
    if (!isMultiRoleWorkflowEnabled()) {
      return NextResponse.json(
        {
          success: false,
          message: 'Adding multiple staff authors requires MULTI_ROLE_WORKFLOW=true.',
        },
        { status: 403 }
      );
    }

    const raw = await req.json();
    const parsed = createAuthorSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const email = body.email.toLowerCase().trim();
    const name = sanitizePlainText(body.name);
    let slug = generateSlug(body.slug || name);

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { success: false, message: 'A user with this email already exists.' },
        { status: 409 }
      );
    }

    const existingSlug = await prisma.author.findUnique({ where: { slug } });
    if (existingSlug) {
      slug = `${slug}-${Date.now().toString().slice(-4)}`;
    }

    const passwordHash = await bcrypt.hash(body.password, 12);
    const created = await prisma.user.create({
      data: {
        email,
        passwordHash,
        role: body.role,
        isActive: true,
        author: {
          create: {
            name,
            slug,
            designation: body.designation ? sanitizePlainText(body.designation) : null,
            shortBio: body.shortBio ? sanitizePlainText(body.shortBio) : null,
            bio: body.bio ? sanitizePlainText(body.bio) : null,
            avatarUrl: body.avatarUrl || null,
            twitter: body.twitter || null,
            linkedin: body.linkedin || null,
            website: body.website || null,
            isActive: true,
          },
        },
      },
      include: { author: true },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'create',
      entityType: 'author',
      entityId: created.author!.id,
      details: { name, email, role: body.role },
    });

    invalidateContentCache(['/about']);
    return NextResponse.json(
      {
        success: true,
        data: {
          ...created.author,
          user: {
            id: created.id,
            email: created.email,
            role: created.role,
            isActive: created.isActive,
          },
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create author error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create author.' }, { status: 500 });
  }
}
