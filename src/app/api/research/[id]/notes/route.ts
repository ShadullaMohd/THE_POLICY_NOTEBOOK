import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { sanitizeContent, sanitizePlainText } from '@/lib/helpers';

export const dynamic = 'force-dynamic';

function normalizeUrl(raw?: string | null): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const noteSchema = z.object({
  title: z.string().trim().min(1, 'Note heading is required').max(200),
  content: z.string().trim().min(1, 'Note details cannot be empty').max(100000),
  sourceUrl: z.string().max(1000).optional().nullable(),
  sourceName: z.string().max(250).optional().nullable(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id: researchId } = await context.params;
    const topic = await prisma.researchTopic.findUnique({ where: { id: researchId } });
    if (!topic) {
      return NextResponse.json({ success: false, message: 'Research topic not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && topic.createdById !== user.id) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const raw = await req.json();
    const parsed = noteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const lastNote = await prisma.researchNote.findFirst({
      where: { researchId },
      orderBy: { sortOrder: 'desc' },
      select: { sortOrder: true },
    });

    const note = await prisma.researchNote.create({
      data: {
        researchId,
        title: sanitizePlainText(parsed.data.title),
        content: sanitizeContent(parsed.data.content),
        sourceUrl: normalizeUrl(parsed.data.sourceUrl),
        sourceName: parsed.data.sourceName?.trim()
          ? sanitizePlainText(parsed.data.sourceName)
          : null,
        sortOrder: (lastNote?.sortOrder ?? -1) + 1,
      },
    });

    await prisma.researchTopic.update({
      where: { id: researchId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ success: true, data: note }, { status: 201 });
  } catch (err) {
    console.error('Create research note error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to add research note.' },
      { status: 500 }
    );
  }
}
