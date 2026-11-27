import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { ArticleFormat, ArticleStatus, Prisma } from '@prisma/client';
import prisma from '@/lib/prisma';
import { CONTENT_CACHE_TAG } from '@/lib/cache';
import { triggerScheduledPublishCheck } from '@/lib/scheduler';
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

const getCachedPublishedArticles = cache((keyJson: string) =>
  unstable_cache(
    async (): Promise<PaginatedResponse<ArticleSummary>> => {
      const params = JSON.parse(keyJson) as {
        category?: string;
        tag?: string;
        author?: string;
        format?: string;
        search?: string;
        featured?: boolean;
        trending?: boolean;
        sort: 'latest' | 'trending' | 'oldest';
        pageNum: number;
        limitNum: number;
      };

      const skip = (params.pageNum - 1) * params.limitNum;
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

      if (
        params.format &&
        Object.values(ArticleFormat).includes(params.format.toUpperCase() as ArticleFormat)
      ) {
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
          take: params.limitNum,
        }),
        prisma.article.count({ where }),
      ]);

      return serialize<PaginatedResponse<ArticleSummary>>({
        items,
        total,
        page: params.pageNum,
        pageSize: params.limitNum,
        totalPages: Math.max(1, Math.ceil(total / params.limitNum)),
      });
    },
    ['published-articles', keyJson],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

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
  triggerScheduledPublishCheck();

  const normalized = {
    category: params.category || undefined,
    tag: params.tag || undefined,
    author: params.author || undefined,
    format: params.format || undefined,
    search: params.search?.trim() || undefined,
    featured: Boolean(params.featured),
    trending: Boolean(params.trending),
    sort: params.sort || 'latest',
    pageNum: Math.max(1, params.page || 1),
    limitNum: Math.min(50, Math.max(1, params.pageSize || 12)),
  };

  return getCachedPublishedArticles(JSON.stringify(normalized));
}

const getCachedPublishedArticleBySlug = cache((slug: string) =>
  unstable_cache(
    async (): Promise<Article | null> => {
      const article = await prisma.article.findFirst({
        where: {
          slug,
          status: ArticleStatus.PUBLISHED,
          publishedAt: { lte: new Date() },
        },
        include: {
          author: true,
          category: true,
          tags: { include: { tag: true } },
          references: { orderBy: { sortOrder: 'asc' } },
        },
      });
      return article ? serialize<Article>(article) : null;
    },
    ['published-article-by-slug', slug],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export async function queryArticleBySlug(
  slug: string,
  options: { allowUnpublishedFor?: { role: string; authorId?: string | null } | null; incrementView?: boolean } = {}
): Promise<Article | null> {
  triggerScheduledPublishCheck();

  const published = await getCachedPublishedArticleBySlug(slug);
  if (published) {
    if (options.incrementView) {
      void prisma.article
        .update({
          where: { id: published.id },
          data: { viewCount: { increment: 1 } },
        })
        .catch(() => {});
    }
    return published;
  }

  const viewer = options.allowUnpublishedFor;
  if (!viewer) return null;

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
    const canView =
      viewer.role === 'ADMIN' ||
      viewer.role === 'EDITOR' ||
      (viewer.authorId && viewer.authorId === article.authorId);
    if (!canView) return null;
  } else if (options.incrementView) {
    void prisma.article
      .update({
        where: { id: article.id },
        data: { viewCount: { increment: 1 } },
      })
      .catch(() => {});
  }

  return serialize<Article>(article);
}

const getCachedRelatedArticles = cache((slug: string, contextKey: string) =>
  unstable_cache(
    async (): Promise<ArticleSummary[]> => {
      let articleInfo: { id: string; categoryId: string; tagIds: string[] } | null = null;
      if (contextKey) {
        articleInfo = JSON.parse(contextKey) as { id: string; categoryId: string; tagIds: string[] };
      } else {
        const found = await prisma.article.findUnique({
          where: { slug },
          select: { id: true, categoryId: true, tags: { select: { tagId: true } } },
        });
        if (found) {
          articleInfo = {
            id: found.id,
            categoryId: found.categoryId,
            tagIds: found.tags.map((t) => t.tagId),
          };
        }
      }

      if (!articleInfo) return [];

      const related = await prisma.article.findMany({
        where: {
          id: { not: articleInfo.id },
          status: ArticleStatus.PUBLISHED,
          publishedAt: { lte: new Date() },
          OR: [
            { categoryId: articleInfo.categoryId },
            ...(articleInfo.tagIds.length > 0
              ? [{ tags: { some: { tagId: { in: articleInfo.tagIds } } } }]
              : []),
          ],
        },
        select: summarySelect,
        orderBy: [{ publishedAt: 'desc' }],
        take: 3,
      });

      return serialize<ArticleSummary[]>(related);
    },
    ['related-articles', slug, contextKey],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export async function queryRelatedArticles(
  slug: string,
  knownContext?: { id: string; categoryId: string; tagIds: string[] }
): Promise<ArticleSummary[]> {
  const key = knownContext ? JSON.stringify(knownContext) : '';
  return getCachedRelatedArticles(slug, key);
}

const getCachedPublishedCategories = cache(() =>
  unstable_cache(
    async (): Promise<Category[]> => {
      const pubWhere: Prisma.ArticleWhereInput = {
        status: ArticleStatus.PUBLISHED,
        publishedAt: { lte: new Date() },
      };
      const categories = await prisma.category.findMany({
        where: { articles: { some: pubWhere } },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: {
          _count: {
            select: {
              articles: { where: pubWhere },
            },
          },
        },
      });
      return serialize<Category[]>(categories);
    },
    ['published-categories'],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export async function queryCategories(onlyPublished = false): Promise<Category[]> {
  if (onlyPublished) {
    return getCachedPublishedCategories();
  }
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: {
        select: {
          articles: true,
        },
      },
    },
  });
  return serialize<Category[]>(categories);
}

export async function queryPublishedCategories(): Promise<Category[]> {
  return getCachedPublishedCategories();
}

const getCachedPublishedTags = cache(() =>
  unstable_cache(
    async (): Promise<Tag[]> => {
      const pubWhere: Prisma.ArticleWhereInput = {
        status: ArticleStatus.PUBLISHED,
        publishedAt: { lte: new Date() },
      };
      const tags = await prisma.tag.findMany({
        where: { articles: { some: { article: pubWhere } } },
        orderBy: { name: 'asc' },
        include: {
          _count: {
            select: {
              articles: { where: { article: pubWhere } },
            },
          },
        },
      });
      return serialize<Tag[]>(tags);
    },
    ['published-tags'],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export async function queryTags(onlyPublished = false): Promise<Tag[]> {
  if (onlyPublished) {
    return getCachedPublishedTags();
  }
  const tags = await prisma.tag.findMany({
    orderBy: { name: 'asc' },
    include: {
      _count: {
        select: {
          articles: true,
        },
      },
    },
  });
  return serialize<Tag[]>(tags);
}

const FORMAT_ORDER: ArticleFormat[] = ['NEWS', 'ANALYSIS', 'EXPLAINER', 'RESEARCH', 'OPINION'];

const getCachedPublishedFormats = cache((categoryId?: string, categorySlug?: string) =>
  unstable_cache(
    async (): Promise<ArticleFormat[]> => {
      const rows = await prisma.article.groupBy({
        by: ['format'],
        where: {
          status: ArticleStatus.PUBLISHED,
          publishedAt: { lte: new Date() },
          ...(categoryId ? { categoryId } : {}),
          ...(categorySlug ? { category: { slug: categorySlug } } : {}),
        },
      });
      const present = new Set(rows.map((r) => r.format));
      return FORMAT_ORDER.filter((fmt) => present.has(fmt));
    },
    ['published-formats', categoryId || 'all', categorySlug || 'all'],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export async function queryPublishedFormats(categoryId?: string): Promise<ArticleFormat[]> {
  return getCachedPublishedFormats(categoryId, undefined);
}

export async function queryPublishedFormatsByCategorySlug(
  categorySlug: string
): Promise<ArticleFormat[]> {
  return getCachedPublishedFormats(undefined, categorySlug);
}

export const queryActiveAuthors = cache(() =>
  unstable_cache(
    async (): Promise<Author[]> => {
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
    },
    ['active-authors'],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export const queryCategoryBySlug = cache((slug: string) =>
  unstable_cache(
    async (): Promise<Category | null> => {
      const category = await prisma.category.findUnique({
        where: { slug },
        include: { _count: { select: { articles: true } } },
      });
      return category ? serialize<Category>(category) : null;
    },
    ['category-by-slug', slug],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export const queryAuthorBySlug = cache((slug: string) =>
  unstable_cache(
    async (): Promise<Author | null> => {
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
    },
    ['author-by-slug', slug],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

const getCachedHomepageData = cache(() =>
  unstable_cache(
    async (): Promise<{
      latest: ArticleSummary[];
      highlighted: ArticleSummary[];
      categories: Category[];
    }> => {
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
          where: { articles: { some: publishedWhere } },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: { _count: { select: { articles: { where: publishedWhere } } } },
        }),
      ]);

      return serialize<{
        latest: ArticleSummary[];
        highlighted: ArticleSummary[];
        categories: Category[];
      }>({ latest, highlighted, categories });
    },
    ['homepage-data'],
    { tags: [CONTENT_CACHE_TAG], revalidate: 60 }
  )()
);

export async function queryHomepageData(): Promise<{
  latest: ArticleSummary[];
  highlighted: ArticleSummary[];
  categories: Category[];
}> {
  triggerScheduledPublishCheck();
  return getCachedHomepageData();
}
