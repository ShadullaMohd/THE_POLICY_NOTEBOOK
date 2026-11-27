import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { generateSlug, sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';
import { invalidateContentCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';

const categoryUpdateSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  color: z.string().max(30).optional().nullable(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const category = await prisma.category.findFirst({
      where: { OR: [{ slug: id }, { id }] },
      include: { _count: { select: { articles: true } } },
    });
    if (!category) {
      return NextResponse.json({ success: false, message: 'Category not found.' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: category });
  } catch (err) {
    console.error('Get category error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load category.' },
      { status: 500 }
    );
  }
}

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Category not found.' }, { status: 404 });
    }

    const raw = await req.json();
    const parsed = categoryUpdateSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const name = body.name ? sanitizePlainText(body.name) : existing.name;
    const slug = body.slug ? generateSlug(body.slug) : existing.slug;

    const updated = await prisma.category.update({
      where: { id },
      data: {
        name,
        slug,
        description:
          body.description !== undefined
            ? body.description
              ? sanitizePlainText(body.description)
              : null
            : existing.description,
        color: body.color !== undefined ? body.color : existing.color,
        sortOrder: body.sortOrder !== undefined ? body.sortOrder : existing.sortOrder,
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'update',
      entityType: 'category',
      entityId: id,
      details: { name: updated.name },
    });

    invalidateContentCache(['/search', `/category/${updated.slug}`]);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update category error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to update category.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id } = await context.params;
    const count = await prisma.article.count({ where: { categoryId: id } });
    if (count > 0) {
      return NextResponse.json(
        {
          success: false,
          message: `Cannot delete category with ${count} associated article(s). Reassign them first.`,
        },
        { status: 400 }
      );
    }

    await prisma.category.delete({ where: { id } });
    await recordAuditLog({
      userId: user.id,
      action: 'delete',
      entityType: 'category',
      entityId: id,
    });

    invalidateContentCache(['/search']);
    return NextResponse.json({ success: true, data: null, message: 'Category deleted.' });
  } catch (err) {
    console.error('Delete category error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to delete category.' },
      { status: 500 }
    );
  }
}
