import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { generateSlug, sanitizePlainText } from '@/lib/helpers';
import { invalidateContentCache } from '@/lib/cache';

const tagSchema = z.object({
  name: z.string().min(2).max(60),
  slug: z.string().min(2).max(60).optional(),
});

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
    const raw = await req.json();
    const parsed = tagSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Validation failed' }, { status: 400 });
    }

    const name = sanitizePlainText(parsed.data.name);
    const slug = generateSlug(parsed.data.slug || name);
    const updated = await prisma.tag.update({ where: { id }, data: { name, slug } });
    invalidateContentCache(['/search']);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update tag error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update tag.' }, { status: 500 });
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
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id } = await context.params;
    await prisma.tag.delete({ where: { id } });
    invalidateContentCache(['/search']);
    return NextResponse.json({ success: true, data: null, message: 'Tag deleted.' });
  } catch (err) {
    console.error('Delete tag error:', err);
    return NextResponse.json({ success: false, message: 'Failed to delete tag.' }, { status: 500 });
  }
}
