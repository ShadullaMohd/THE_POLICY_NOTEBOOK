import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { sanitizeContent, sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

function normalizeUrl(raw?: string | null): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

const createTopicSchema = z.object({
  title: z.string().trim().min(2, 'Article / research title is required').max(300),
  summary: z.string().max(4000).optional().nullable(),
  status: z.enum(['IN_PROGRESS', 'READY', 'ARCHIVED']).optional().default('IN_PROGRESS'),
  initialNote: z
    .object({
      title: z.string().trim().min(1).max(200),
      content: z.string().trim().min(1).max(20000),
      sourceUrl: z.string().max(1000).optional().nullable(),
      sourceName: z.string().max(250).optional().nullable(),
    })
    .optional()
    .nullable(),
});

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserFromRequest(req);
    if (!user) {
      return NextResponse.json({ success: false, message: 'Authentication required.' }, { status: 401 });
    }
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    const topics = await prisma.researchTopic.findMany({
      where: isPrivileged ? undefined : { createdById: user.id },
      orderBy: [{ updatedAt: 'desc' }, { createdAt: 'desc' }],
      include: {
        notes: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
        articles: {
          select: { id: true, title: true, slug: true, status: true },
          orderBy: { updatedAt: 'desc' },
        },
        _count: {
          select: { notes: true, articles: true },
        },
      },
    });

    return NextResponse.json({ success: true, data: topics });
  } catch (err) {
    console.error('List research topics error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load research notebooks.' },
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
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const raw = await req.json();
    const parsed = createTopicSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const { title, summary, status, initialNote } = parsed.data;
    const topic = await prisma.researchTopic.create({
      data: {
        title: sanitizePlainText(title),
        summary: summary?.trim() ? summary.trim() : null,
        status,
        createdById: user.id,
        notes: initialNote
          ? {
              create: {
                title: sanitizePlainText(initialNote.title),
                content: sanitizeContent(initialNote.content),
                sourceUrl: normalizeUrl(initialNote.sourceUrl),
                sourceName: initialNote.sourceName?.trim()
                  ? sanitizePlainText(initialNote.sourceName)
                  : null,
                sortOrder: 0,
              },
            }
          : undefined,
      },
      include: {
        notes: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        articles: { select: { id: true, title: true, slug: true, status: true } },
        _count: { select: { notes: true, articles: true } },
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'create',
      entityType: 'research_topic',
      entityId: topic.id,
      details: { title: topic.title },
    });

    return NextResponse.json({ success: true, data: topic }, { status: 201 });
  } catch (err) {
    console.error('Create research topic error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to create research notebook.' },
      { status: 500 }
    );
  }
}
