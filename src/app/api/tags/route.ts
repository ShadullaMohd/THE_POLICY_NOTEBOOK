import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { generateSlug, sanitizePlainText } from '@/lib/helpers';
import { queryTags } from '@/lib/queries';
import { invalidateContentCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';

const tagSchema = z.object({
  name: z.string().min(2).max(60),
  slug: z.string().min(2).max(60).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const onlyPublished = req.nextUrl.searchParams.get('onlyPublished') === 'true';
    const tags = await queryTags(onlyPublished);
    return NextResponse.json({ success: true, data: tags });
  } catch (err) {
    console.error('List tags error:', err);
    return NextResponse.json({ success: false, message: 'Failed to load tags.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const raw = await req.json();
    const parsed = tagSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const name = sanitizePlainText(parsed.data.name);
    const slug = generateSlug(parsed.data.slug || name);
    const existing = await prisma.tag.findFirst({ where: { OR: [{ name }, { slug }] } });
    if (existing) {
      return NextResponse.json({ success: true, data: existing });
    }

    const tag = await prisma.tag.create({ data: { name, slug } });
    invalidateContentCache(['/search']);
    return NextResponse.json({ success: true, data: tag }, { status: 201 });
  } catch (err) {
    console.error('Create tag error:', err);
    return NextResponse.json({ success: false, message: 'Failed to create tag.' }, { status: 500 });
  }
}
