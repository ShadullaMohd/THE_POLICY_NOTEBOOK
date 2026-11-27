import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BookOpen, ExternalLink, FileText, FlaskConical, AlertTriangle } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { ArticleHeader } from '@/components/article/ArticleHeader';
import { ArticleContentRenderer } from '@/components/article/ArticleContentRenderer';
import { TableOfContents } from '@/components/article/TableOfContents';
import { extractHeadingsFromHtml } from '@/lib/helpers';
import { AuthorCard } from '@/components/article/AuthorCard';
import { ArticleEngagementSection } from '@/components/article/ArticleEngagement';
import { RelatedArticles } from '@/components/article/RelatedArticles';
import { ReadingProgressBar } from '@/components/article/ReadingProgressBar';
import { NewsletterCTA } from '@/components/home/NewsletterCTA';
import { EditorialImage } from '@/components/ui/EditorialImage';
import { getAuthUserFromRequest } from '@/lib/auth';
import { queryArticleBySlug, queryRelatedArticles } from '@/lib/queries';

function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await queryArticleBySlug(slug);
  if (!article) {
    return { title: 'Article Not Found' };
  }

  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt || article.subtitle || '';
  const canonical = article.canonicalUrl || `${getSiteUrl()}/article/${article.slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: 'article',
      publishedTime: article.publishedAt || article.createdAt,
      authors: [article.author.name],
      ...(article.featuredImage ? { images: [{ url: article.featuredImage }] } : {}),
    },
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const currentUser = await getAuthUserFromRequest();

  const article = await queryArticleBySlug(slug, {
    allowUnpublishedFor: currentUser
      ? { role: currentUser.role, authorId: currentUser.authorId }
      : null,
    incrementView: true,
  });

  if (!article) {
    notFound();
  }

  const [relatedArticles] = await Promise.all([
    queryRelatedArticles(slug, {
      id: article.id,
      categoryId: article.categoryId || article.category.id,
      tagIds: article.tags.map((t) => t.tag.id),
    }),
  ]);
  const headings = extractHeadingsFromHtml(article.content || '');
  const siteUrl = getSiteUrl();

  const hasResearchNotes = Boolean(
    article.abstract ||
    article.researchQuestion ||
    article.methodology ||
    article.policyImplications
  );

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: article.excerpt || article.subtitle || '',
    datePublished: article.publishedAt || article.createdAt,
    dateModified: article.lastEditedAt || article.updatedAt,
    author: {
      '@type': 'Person',
      name: article.author.name,
      url: `${siteUrl}/author/${article.author.slug}`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'The Policy Notebook',
      url: siteUrl,
    },
    mainEntityOfPage: `${siteUrl}/article/${article.slug}`,
    ...(article.featuredImage ? { image: [article.featuredImage] } : {}),
  };

  return (
    <Layout>
      <ReadingProgressBar />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {article.status !== 'PUBLISHED' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs font-medium text-amber-900 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>
            Editorial Preview Mode — Status: <strong>{article.status.replace('_', ' ')}</strong>.
            This draft is visible only to authorized newsroom staff.
          </span>
          <Link href={`/admin/articles/edit/${article.id}`} className="underline font-semibold ml-2">
            Edit Article
          </Link>
        </div>
      )}

      <article className="pb-14">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
          <ArticleHeader article={article} />

          {article.featuredImage && (
            <figure className="max-w-4xl mx-auto mb-10">
              <div className="overflow-hidden bg-charcoal-100 border border-charcoal-200">
                <EditorialImage
                  src={article.featuredImage}
                  alt={article.title}
                  priority
                  className="w-full max-h-[540px] object-cover"
                />
              </div>
              {article.imageCaption && (
                <figcaption className="mt-2.5 text-xs text-charcoal-400 italic border-l-2 border-charcoal-200 pl-3">
                  {article.imageCaption}
                </figcaption>
              )}
            </figure>
          )}

          {hasResearchNotes && (
            <section
              aria-label="Research Summary"
              className="max-w-4xl mx-auto mb-10 bg-white border border-charcoal-200 border-t-4 border-t-navy-500 p-6 sm:p-8"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-navy-500 mb-4">
                <FlaskConical className="w-4 h-4" />
                <span>Research &amp; Policy Brief Summary</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm text-charcoal-600">
                {article.abstract && (
                  <div className="md:col-span-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                      Abstract
                    </h2>
                    <p className="leading-relaxed">{article.abstract}</p>
                  </div>
                )}
                {article.researchQuestion && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                      Core Question
                    </h2>
                    <p className="leading-relaxed">{article.researchQuestion}</p>
                  </div>
                )}
                {article.methodology && (
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mb-1.5">
                      Methodology &amp; Sources
                    </h2>
                    <p className="leading-relaxed">{article.methodology}</p>
                  </div>
                )}
                {article.policyImplications && (
                  <div className="md:col-span-2 bg-cream-50 p-4 border-l-2 border-burgundy-500">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-burgundy-600 mb-1.5">
                      Key Policy Implications
                    </h2>
                    <p className="leading-relaxed text-charcoal-700">{article.policyImplications}</p>
                  </div>
                )}
              </div>
            </section>
          )}

          <div className="max-w-wide mx-auto">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
              {headings.length > 0 && (
                <aside className="lg:col-span-3">
                  <TableOfContents headings={headings} />
                </aside>
              )}

              <div className={headings.length > 0 ? 'lg:col-span-8' : 'lg:col-span-8 lg:col-start-3'}>
                <ArticleContentRenderer html={article.content} />

                {article.tags && article.tags.length > 0 && (
                  <div className="mt-10 pt-6 border-t border-charcoal-200 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-charcoal-400 mr-1">
                      Topics:
                    </span>
                    {article.tags.map(({ tag }) => (
                      <Link
                        key={tag.id}
                        href={`/search?tag=${tag.slug}`}
                        className="px-3 py-1 bg-white border border-charcoal-200 text-xs font-medium text-charcoal-600 hover:border-navy-500 hover:text-navy-500 transition-colors"
                      >
                        {tag.name}
                      </Link>
                    ))}
                  </div>
                )}

                {article.references && article.references.length > 0 && (
                  <section
                    aria-label="Citations and References"
                    className="mt-8 sm:mt-10 bg-white border border-charcoal-200 p-4 sm:p-6"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-navy-500 mb-4">
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>Notes, Data Sources &amp; References</span>
                    </div>
                    <ol className="space-y-3 list-decimal list-inside text-sm text-charcoal-600 break-words">
                      {article.references.map((ref, idx) => (
                        <li key={ref.id || idx} className="leading-relaxed">
                          <span className="font-medium text-charcoal-700">{ref.title}</span>
                          {ref.source && <span className="text-charcoal-400"> — {ref.source}</span>}
                          {ref.url && (
                            <a
                              href={ref.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-navy-500 hover:text-burgundy-500 ml-2 text-xs font-medium break-all"
                            >
                              Source <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                <AuthorCard author={article.author} />

                {article.status === 'PUBLISHED' && (
                  <ArticleEngagementSection slug={article.slug} />
                )}

                <div className="mt-8 pt-6 border-t border-charcoal-200 flex flex-wrap items-center justify-between gap-3 text-xs text-charcoal-400">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 shrink-0" />
                    Published in{' '}
                    <Link
                      href={`/category/${article.category.slug}`}
                      className="text-navy-500 hover:underline font-medium"
                    >
                      {article.category.name}
                    </Link>
                  </span>
                  <Link href="/" className="text-navy-500 hover:underline font-medium">
                    Back to Front Page →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </article>

      <RelatedArticles articles={relatedArticles} />
      <NewsletterCTA />
    </Layout>
  );
}
