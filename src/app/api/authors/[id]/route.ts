import { NextRequest, NextResponse } from 'next/server';
import { UserRole } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { getAuthUserFromRequest, invalidateAuthUserCache } from '@/lib/auth';
import { generateSlug, sanitizePlainText } from '@/lib/helpers';
import { recordAuditLog } from '@/lib/audit';
import { summarySelect } from '@/lib/queries';
import { invalidateContentCache } from '@/lib/cache';

export const dynamic = 'force-dynamic';

const updateAuthorSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  slug: z.string().max(120).optional(),
  designation: z.string().max(150).optional().nullable(),
  shortBio: z.string().max(400).optional().nullable(),
  bio: z.string().max(5000).optional().nullable(),
  avatarUrl: z.string().max(1000).optional().nullable(),
  twitter: z.string().max(255).optional().nullable(),
  linkedin: z.string().max(255).optional().nullable(),
  website: z.string().max(255).optional().nullable(),
  isActive: z.boolean().optional(),
  role: z.nativeEnum(UserRole).optional(),
});

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: slug } = await context.params;
    const page = Math.max(1, parseInt(req.nextUrl.searchParams.get('page') || '1', 10) || 1);
    const pageSize = Math.min(
      30,
      Math.max(1, parseInt(req.nextUrl.searchParams.get('pageSize') || '10', 10) || 10)
    );

    const author = await prisma.author.findFirst({
      where: { OR: [{ slug }, { id: slug }] },
      select: {
        id: true,
        name: true,
        slug: true,
        bio: true,
        shortBio: true,
        avatarUrl: true,
        designation: true,
        twitter: true,
        linkedin: true,
        website: true,
        isActive: true,
      },
    });

    if (!author || !author.isActive) {
      return NextResponse.json({ success: false, message: 'Author not found.' }, { status: 404 });
    }

    const where = {
      authorId: author.id,
      status: 'PUBLISHED' as const,
      publishedAt: { lte: new Date() },
    };

    const [articles, total] = await Promise.all([
      prisma.article.findMany({
        where,
        orderBy: { publishedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: summarySelect,
      }),
      prisma.article.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        author,
        articles: {
          items: articles,
          total,
          page,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        },
      },
    });
  } catch (err) {
    console.error('Get author error:', err);
    return NextResponse.json({ success: false, message: 'Failed to load author.' }, { status: 500 });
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

    const { id } = await context.params;
    const existing = await prisma.author.findUnique({ where: { id }, include: { user: true } });
    if (!existing) {
      return NextResponse.json({ success: false, message: 'Author not found.' }, { status: 404 });
    }

    const isAdmin = user.role === 'ADMIN';
    if (!isAdmin && existing.userId !== user.id) {
      return NextResponse.json(
        { success: false, message: 'Not authorized to update this author profile.' },
        { status: 403 }
      );
    }

    const raw = await req.json();
    const parsed = updateAuthorSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: parsed.error.errors[0]?.message || 'Validation failed' },
        { status: 400 }
      );
    }

    const body = parsed.data;
    const slug = body.slug ? generateSlug(body.slug) : existing.slug;

    const updated = await prisma.$transaction(async (tx) => {
      if (isAdmin && (body.role !== undefined || body.isActive !== undefined)) {
        await tx.user.update({
          where: { id: existing.userId },
          data: {
            ...(body.role !== undefined ? { role: body.role } : {}),
            ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
          },
        });
      }

      return tx.author.update({
        where: { id },
        data: {
          name: body.name !== undefined ? sanitizePlainText(body.name) : existing.name,
          slug,
          designation:
            body.designation !== undefined
              ? body.designation
                ? sanitizePlainText(body.designation)
                : null
              : existing.designation,
          shortBio:
            body.shortBio !== undefined
              ? body.shortBio
                ? sanitizePlainText(body.shortBio)
                : null
              : existing.shortBio,
          bio:
            body.bio !== undefined
              ? body.bio
                ? sanitizePlainText(body.bio)
                : null
              : existing.bio,
          avatarUrl: body.avatarUrl !== undefined ? body.avatarUrl || null : existing.avatarUrl,
          twitter: body.twitter !== undefined ? body.twitter || null : existing.twitter,
          linkedin: body.linkedin !== undefined ? body.linkedin || null : existing.linkedin,
          website: body.website !== undefined ? body.website || null : existing.website,
          isActive: isAdmin && body.isActive !== undefined ? body.isActive : existing.isActive,
        },
        include: {
          user: { select: { id: true, email: true, role: true, isActive: true } },
          _count: { select: { articles: true } },
        },
      });
    });

    await recordAuditLog({
      userId: user.id,
      action: 'update',
      entityType: 'author',
      entityId: id,
      details: { name: updated.name },
    });

    invalidateAuthUserCache(existing.userId);
    invalidateContentCache(['/about', `/author/${updated.slug}`]);
    return NextResponse.json({ success: true, data: updated });
  } catch (err) {
    console.error('Update author error:', err);
    return NextResponse.json({ success: false, message: 'Failed to update author.' }, { status: 500 });
  }
}
