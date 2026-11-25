import { ArticleFormat, ArticleStatus, Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { publishDueScheduledArticles } from '@/lib/scheduler';
import type { Article, ArticleSummary, Author, Category, PaginatedResponse, Tag } from '@/types';

export const summarySelect = {
  id: true,
  title: true,
  subtitle: true,
  slug: true,
  excerpt: true,
  featuredImage: true,
  imageCaption: true,
  format: true,
  status: true,
  readingTime: true,
  wordCount: true,
  viewCount: true,
  isFeatured: true,
  isTrending: true,
  publishedAt: true,
  scheduledAt: true,
  lastEditedAt: true,
  createdAt: true,
  updatedAt: true,
  author: {
    select: {
      id: true,
      name: true,
      slug: true,
      shortBio: true,
      avatarUrl: true,
      designation: true,
    },
  },
  category: {
    select: {
      id: true,
      name: true,
      slug: true,
      color: true,
      sortOrder: true,
    },
  },
  tags: {
    select: {
      tag: {
        select: {
          id: true,
          name: true,
          slug: true,
        },
      },
    },
  },
  _count: {
    select: {
      likes: true,
      comments: true,
    },
  },
} satisfies Prisma.ArticleSelect;

function serialize<T>(data: unknown): T {
  return JSON.parse(JSON.stringify(data)) as T;
}

export async function queryPublishedArticles(params: {
  category?: string;
  tag?: string;
  author?: string;
  format?: string;
  search?: string;
  featured?: boolean;
  trending?: boolean;
  sort?: 'latest' | 'trending' | 'oldest';
  page?: number;
  pageSize?: number;
} = {}): Promise<PaginatedResponse<ArticleSummary>> {
  await publishDueScheduledArticles();

  const pageNum = Math.max(1, params.page || 1);
  const limitNum = Math.min(50, Math.max(1, params.pageSize || 12));
  const skip = (pageNum - 1) * limitNum;

  const where: Prisma.ArticleWhereInput = {
    status: ArticleStatus.PUBLISHED,
    publishedAt: { lte: new Date() },
  };

  if (params.category) {
    const slugs = params.category.split(',').map((s) => s.trim()).filter(Boolean);
    where.category = slugs.length > 1 ? { slug: { in: slugs } } : { slug: slugs[0] };
  }

  if (params.tag) {
    where.tags = { some: { tag: { slug: params.tag.trim() } } };
  }

  if (params.author) {
    where.author = { slug: params.author.trim() };
  }

  if (params.format && Object.values(ArticleFormat).includes(params.format.toUpperCase() as ArticleFormat)) {
    where.format = params.format.toUpperCase() as ArticleFormat;
  }

  if (params.featured) where.isFeatured = true;
  if (params.trending) where.isTrending = true;

  if (params.search && params.search.trim()) {
    const q = params.search.trim();
    where.OR = [
      { title: { contains: q, mode: 'insensitive' } },
      { subtitle: { contains: q, mode: 'insensitive' } },
      { excerpt: { contains: q, mode: 'insensitive' } },
      { content: { contains: q, mode: 'insensitive' } },
      { abstract: { contains: q, mode: 'insensitive' } },
      { author: { name: { contains: q, mode: 'insensitive' } } },
      { tags: { some: { tag: { name: { contains: q, mode: 'insensitive' } } } } },
    ];
  }

  let orderBy: Prisma.ArticleOrderByWithRelationInput[] = [
    { publishedAt: 'desc' },
    { createdAt: 'desc' },
  ];

  if (params.sort === 'trending') {
    orderBy = [{ isTrending: 'desc' }, { viewCount: 'desc' }, { publishedAt: 'desc' }];
  } else if (params.sort === 'oldest') {
    orderBy = [{ publishedAt: 'asc' }, { createdAt: 'asc' }];
  }

  const [items, total] = await Promise.all([
    prisma.article.findMany({
      where,
      select: summarySelect,
      orderBy,
      skip,
      take: limitNum,
    }),
    prisma.article.count({ where }),
  ]);

  return serialize<PaginatedResponse<ArticleSummary>>({
    items,
    total,
    page: pageNum,
    pageSize: limitNum,
    totalPages: Math.max(1, Math.ceil(total / limitNum)),
  });
}

export async function queryArticleBySlug(
  slug: string,
  options: { allowUnpublishedFor?: { role: string; authorId?: string | null } | null; incrementView?: boolean } = {}
): Promise<Article | null> {
  await publishDueScheduledArticles();

  const article = await prisma.article.findUnique({
    where: { slug },
    include: {
      author: true,
      category: true,
      tags: { include: { tag: true } },
      references: { orderBy: { sortOrder: 'asc' } },
    },
  });

  if (!article) return null;

  const isPublished =
    article.status === ArticleStatus.PUBLISHED &&
    (!article.publishedAt || article.publishedAt <= new Date());

  if (!isPublished) {
    const viewer = options.allowUnpublishedFor;
    const canView =
      viewer &&
      (viewer.role === 'ADMIN' ||
        viewer.role === 'EDITOR' ||
        (viewer.authorId && viewer.authorId === article.authorId));
    if (!canView) return null;
  } else if (options.incrementView) {
    prisma.article
      .update({
        where: { id: article.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {});
  }

  return serialize<Article>(article);
}

export async function queryRelatedArticles(slug: string): Promise<ArticleSummary[]> {
  const article = await prisma.article.findUnique({
    where: { slug },
    select: { id: true, categoryId: true, tags: { select: { tagId: true } } },
  });
  if (!article) return [];

  const tagIds = article.tags.map((t) => t.tagId);
  const related = await prisma.article.findMany({
    where: {
      id: { not: article.id },
      status: ArticleStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
      OR: [
        { categoryId: article.categoryId },
        ...(tagIds.length > 0 ? [{ tags: { some: { tagId: { in: tagIds } } } }] : []),
      ],
    },
    select: summarySelect,
    orderBy: [{ publishedAt: 'desc' }],
    take: 3,
  });

  return serialize<ArticleSummary[]>(related);
}

export async function queryCategories(): Promise<Category[]> {
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: { _count: { select: { articles: true } } },
  });
  return serialize<Category[]>(categories);
}

export async function queryTags(): Promise<Tag[]> {
  const tags = await prisma.tag.findMany({
    orderBy: { name: 'asc' },
    include: { _count: { select: { articles: true } } },
  });
  return serialize<Tag[]>(tags);
}

export async function queryActiveAuthors(): Promise<Author[]> {
  const authors = await prisma.author.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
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
  return serialize<Author[]>(authors);
}

export async function queryCategoryBySlug(slug: string): Promise<Category | null> {
  const category = await prisma.category.findUnique({
    where: { slug },
    include: { _count: { select: { articles: true } } },
  });
  return category ? serialize<Category>(category) : null;
}

export async function queryAuthorBySlug(slug: string): Promise<Author | null> {
  const author = await prisma.author.findUnique({
    where: { slug },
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
  return author ? serialize<Author>(author) : null;
}

export async function queryHomepageData(): Promise<{
  latest: ArticleSummary[];
  highlighted: ArticleSummary[];
  categories: Category[];
}> {
  await publishDueScheduledArticles();

  const publishedWhere: Prisma.ArticleWhereInput = {
    status: ArticleStatus.PUBLISHED,
    publishedAt: { lte: new Date() },
  };

  const [latest, highlighted, categories] = await Promise.all([
    prisma.article.findMany({
      where: publishedWhere,
      select: summarySelect,
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      take: 24,
    }),
    prisma.article.findMany({
      where: {
        ...publishedWhere,
        OR: [{ isFeatured: true }, { isTrending: true }],
      },
      select: summarySelect,
      orderBy: [{ isFeatured: 'desc' }, { viewCount: 'desc' }, { publishedAt: 'desc' }],
      take: 10,
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { articles: true } } },
    }),
  ]);

  return serialize<{
    latest: ArticleSummary[];
    highlighted: ArticleSummary[];
    categories: Category[];
  }>({ latest, highlighted, categories });
}
