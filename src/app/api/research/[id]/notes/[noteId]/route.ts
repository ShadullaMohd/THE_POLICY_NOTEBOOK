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

const updateNoteSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z.string().trim().min(1).max(100000).optional(),
  sourceUrl: z.string().max(1000).optional().nullable(),
  sourceName: z.string().max(250).optional().nullable(),
});

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string; noteId: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id: researchId, noteId } = await context.params;
    const existing = await prisma.researchNote.findFirst({
      where: { id: noteId, researchId },
      include: { research: { select: { createdById: true } } },
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Research note not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && existing.research.createdById !== user.id) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const raw = await req.json();
    const parsed = updateNoteSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const updated = await prisma.researchNote.update({
      where: { id: noteId },
      data: {
        title: body.title !== undefined ? sanitizePlainText(body.title) : existing.title,
        content:
          body.content !== undefined ? sanitizeContent(body.content) : existing.content,
        sourceUrl:
          body.sourceUrl !== undefined ? normalizeUrl(body.sourceUrl) : existing.sourceUrl,
        sourceName:
          body.sourceName !== undefined
            ? body.sourceName?.trim()
              ? sanitizePlainText(body.sourceName)
              : null
            : existing.sourceName,
      },
    });

    await prisma.researchTopic.update({
      where: { id: researchId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update research note error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to update research note.' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string; noteId: string }> }
) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id: researchId, noteId } = await context.params;
    const existing = await prisma.researchNote.findFirst({
      where: { id: noteId, researchId },
      include: { research: { select: { createdById: true } } },
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Research note not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && existing.research.createdById !== user.id) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    await prisma.researchNote.delete({ where: { id: noteId } });
    await prisma.researchTopic.update({
      where: { id: researchId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ success: true, data: null, message: 'Research note deleted.' });
  } catch (err) {
    console.error('Delete research note error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to delete research note.' },
      { status: 500 }
    );
  }
}
