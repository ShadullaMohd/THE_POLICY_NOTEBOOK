import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, hasCmsRole } from '@/lib/auth';
import { sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

const updateTopicSchema = z.object({
  title: z.string().trim().min(2).max(300).optional(),
  summary: z.string().max(4000).optional().nullable(),
  status: z.enum(['IN_PROGRESS', 'READY', 'ARCHIVED']).optional(),
});

export async function GET(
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

    const { id } = await context.params;
    const topic = await prisma.researchTopic.findUnique({
      where: { id },
      include: {
        notes: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        articles: { select: { id: true, title: true, slug: true, status: true } },
        _count: { select: { notes: true, articles: true } },
      },
    });

    if (!topic) {
      return NextResponse.json({ success: false, message: 'Research topic not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && topic.createdById !== user.id) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    return NextResponse.json({ success: true, data: topic });
  } catch (err) {
    console.error('Get research topic error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to load research topic.' },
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
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.researchTopic.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Research topic not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && existing.createdById !== user.id) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const raw = await req.json();
    const parsed = updateTopicSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const updated = await prisma.researchTopic.update({
      where: { id },
      data: {
        title: body.title !== undefined ? sanitizePlainText(body.title) : existing.title,
        summary: body.summary !== undefined ? body.summary?.trim() || null : existing.summary,
        status: body.status ?? existing.status,
      },
      include: {
        notes: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
        articles: { select: { id: true, title: true, slug: true, status: true } },
        _count: { select: { notes: true, articles: true } },
      },
    });

    await recordAuditLog({
      userId: user.id,
      action: 'update',
      entityType: 'research_topic',
      entityId: id,
      details: { title: updated.title },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update research topic error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to update research topic.' },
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
    if (!hasCmsRole(user, 'ADMIN', 'EDITOR', 'AUTHOR', 'CONTRIBUTOR')) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    const { id } = await context.params;
    const existing = await prisma.researchTopic.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Research topic not found.' }, { status: 404 });
    }

    const isPrivileged = user.role === 'ADMIN' || user.role === 'EDITOR';
    if (!isPrivileged && existing.createdById !== user.id) {
      return NextResponse.json({ success: false, message: 'Forbidden.' }, { status: 403 });
    }

    await prisma.researchTopic.delete({ where: { id } });

    await recordAuditLog({
      userId: user.id,
      action: 'delete',
      entityType: 'research_topic',
      entityId: id,
      details: { title: existing.title },
    });

    return NextResponse.json({ success: true, data: null, message: 'Research topic deleted.' });
  } catch (err) {
    console.error('Delete research topic error:', err);
    return NextResponse.json(
      { success: false, message: 'Failed to delete research topic.' },
      { status: 500 }
    );
  }
}
