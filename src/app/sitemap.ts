import type { MetadataRoute } from 'next';
import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';

export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

  const publishedWhere = {
    status: ArticleStatus.PUBLISHED,
    publishedAt: { lte: new Date() },
  };

  const [articles, categories, authors] = await Promise.all([
    prisma.article.findMany({
      where: publishedWhere,
      select: { slug: true, updatedAt: true },
      orderBy: { publishedAt: 'desc' },
    }),
    prisma.category.findMany({
      where: { articles: { some: publishedWhere } },
      select: { slug: true, updatedAt: true },
    }),
    prisma.author.findMany({
      where: { isActive: true, articles: { some: publishedWhere } },
      select: { slug: true, updatedAt: true },
    }),
  ]);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: 'daily', priority: 1.0 },
    { url: `${siteUrl}/about`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/editorial-standards`, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${siteUrl}/contact`, changeFrequency: 'monthly', priority: 0.6 },
    { url: `${siteUrl}/privacy`, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${siteUrl}/terms`, changeFrequency: 'yearly', priority: 0.4 },
  ];

  return [
    ...staticRoutes,
    ...categories.map((c) => ({
      url: `${siteUrl}/category/${encodeURIComponent(c.slug)}`,
      lastModified: c.updatedAt,
      changeFrequency: 'daily' as const,
      priority: 0.8,
    })),
    ...authors.map((a) => ({
      url: `${siteUrl}/author/${encodeURIComponent(a.slug)}`,
      lastModified: a.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    ...articles.map((a) => ({
      url: `${siteUrl}/article/${encodeURIComponent(a.slug)}`,
      lastModified: a.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    })),
  ];
}
