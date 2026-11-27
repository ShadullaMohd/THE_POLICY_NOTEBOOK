import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { generateSlug, sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';
import { queryCategories } from '@/lib/queries';
import { invalidateContentCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';

const categorySchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  color: z.string().max(30).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).optional().default(0),
});

export async function GET(req: NextRequest) {
  try {
    const onlyPublished = req.nextUrl.searchParams.get('onlyPublished') === 'true';
    const categories = await queryCategories(onlyPublished);
    return NextResponse.json({ success: true, data: categories });
  } catch (err) {
    console.error('List categories error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load categories.' },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const raw = await req.json();
    const parsed = categorySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const name = sanitizePlainText(parsed.data.name);
    const slug = generateSlug(parsed.data.slug || name);
    const exists = await prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
    if (exists) {
      return NextResponse.json(
        { success: false, message: 'A category with this name or slug already exists.' },
        { status: 409 }
      );
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug,
        description: parsed.data.description ? sanitizePlainText(parsed.data.description) : null,
        color: parsed.data.color || '#1a3a5c',
        sortOrder: parsed.data.sortOrder ?? 0,
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'create',
      entityType: 'category',
      entityId: category.id,
      details: { name: category.name },
    });

    invalidateContentCache(['/search']);
    return NextResponse.json({ success: true, data: category }, { status: 201 });
  } catch (err) {
    console.error('Create category error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to create category.' },
      { status: 500 }
    );
  }
}
