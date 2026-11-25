import { ArticleStatus } from '@prisma/client';
import prisma from '@/lib/prisma';
import { escapeXml } from '@/lib/helpers';

export const dynamic = 'force-dynamic';

export async function GET() {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/+$/, '');

  const articles = await prisma.article.findMany({
    where: {
      status: ArticleStatus.PUBLISHED,
      publishedAt: { lte: new Date() },
    },
    orderBy: { publishedAt: 'desc' },
    take: 30,
    include: {
      author: { select: { name: true } },
      category: { select: { name: true } },
    },
  });

  const itemsXml = articles
    .map((article) => {
      const link = `${siteUrl}/article/${encodeURIComponent(article.slug)}`;
      const pubDate = (article.publishedAt || article.createdAt).toUTCString();
      return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      <description>${escapeXml(article.excerpt || article.subtitle || '')}</description>
      <category>${escapeXml(article.category.name)}</category>
      <author>${escapeXml(article.author.name)}</author>
      <pubDate>${escapeXml(pubDate)}</pubDate>
    </item>`;
    })
    .join('\n');

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>The Policy Notebook — Policy Research &amp; Analysis</title>
    <link>${escapeXml(siteUrl)}</link>
    <description>Independent policy research, governance analysis, and journalism from India.</description>
    <language>en-in</language>
    <atom:link href="${escapeXml(siteUrl)}/rss.xml" rel="self" type="application/rss+xml" />
${itemsXml}
  </channel>
</rss>`;

  return new Response(rss, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
}
