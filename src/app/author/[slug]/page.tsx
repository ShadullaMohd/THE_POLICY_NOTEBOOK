import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink, Globe } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { ArticleGrid } from '@/components/home/ArticleGrid';
import { NewsletterCTA } from '@/components/home/NewsletterCTA';
import { queryAuthorBySlug, queryPublishedArticles } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const author = await queryAuthorBySlug(slug);
  if (!author) return { title: 'Author Not Found' };

  return {
    title: author.name,
    description:
      author.shortBio ||
      author.bio ||
      `Articles and policy analysis by ${author.name} at The Policy Notebook.`,
  };
}

export default async function AuthorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);

  const [author, articlesData] = await Promise.all([
    queryAuthorBySlug(slug),
    queryPublishedArticles({ author: slug, page, pageSize: 12 }),
  ]);

  if (!author) {
    notFound();
  }

  return (
    <Layout>
      <section className="bg-white border-b border-charcoal-200 py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row gap-6 items-start">
            {author.avatarUrl ? (
              <img
                src={author.avatarUrl}
                alt={author.name}
                className="w-24 h-24 rounded-full object-cover border border-charcoal-200 shrink-0"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-navy-50 text-navy-600 border border-navy-100 flex items-center justify-center font-serif text-3xl font-bold shrink-0">
                {author.name.charAt(0)}
              </div>
            )}

            <div className="flex-1">
              <p className="text-xs font-bold uppercase tracking-widest text-burgundy-500 mb-1">
                Contributor &amp; Analyst
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal-700 mb-1">
                {author.name}
              </h1>
              {author.designation && (
                <p className="text-sm font-medium text-charcoal-400 mb-4">{author.designation}</p>
              )}
              {(author.bio || author.shortBio) && (
                <p className="text-base text-charcoal-500 max-w-3xl leading-relaxed mb-4">
                  {author.bio || author.shortBio}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
                {author.twitter && (
                  <a
                    href={author.twitter}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-navy-500 hover:text-burgundy-500"
                  >
                    X / Twitter <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {author.linkedin && (
                  <a
                    href={author.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-navy-500 hover:text-burgundy-500"
                  >
                    LinkedIn <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {author.website && (
                  <a
                    href={author.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-navy-500 hover:text-burgundy-500"
                  >
                    <Globe className="w-3 h-3" /> Website
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8 pb-3 border-b border-charcoal-200 flex items-center justify-between">
            <h2 className="font-serif text-2xl font-bold text-charcoal-700">
              Published Work ({articlesData.total})
            </h2>
          </div>

          {articlesData.items.length === 0 ? (
            <div className="bg-white border border-charcoal-200 p-10 text-center text-charcoal-400">
              No published articles from this author yet.
            </div>
          ) : (
            <>
              <ArticleGrid articles={articlesData.items} columns={3} />

              {articlesData.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: articlesData.totalPages }, (_, i) => i + 1).map((p) => (
                    <Link
                      key={p}
                      href={`/author/${slug}?page=${p}`}
                      className={`px-3.5 py-1.5 text-sm border ${
                        p === articlesData.page
                          ? 'bg-navy-500 text-white border-navy-500'
                          : 'bg-white text-charcoal-600 border-charcoal-200 hover:border-navy-400'
                      }`}
                    >
                      {p}
                    </Link>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <NewsletterCTA />
    </Layout>
  );
}
