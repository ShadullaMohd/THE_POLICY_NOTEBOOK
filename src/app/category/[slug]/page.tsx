import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Layout } from '@/components/layout/Layout';
import { ArticleGrid } from '@/components/home/ArticleGrid';
import { NewsletterCTA } from '@/components/home/NewsletterCTA';
import {
  queryCategoryBySlug,
  queryPublishedArticles,
  queryPublishedFormatsByCategorySlug,
} from '@/lib/queries';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const category = await queryCategoryBySlug(slug);
  if (!category) return { title: 'Section Not Found' };

  return {
    title: category.name,
    description:
      category.description ||
      `Reporting, analysis, and policy research on ${category.name} from The Policy Notebook.`,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ format?: string; sort?: string; page?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;
  const activeFormat = sp.format && sp.format !== 'ALL' ? sp.format.toUpperCase() : 'ALL';
  const sort = sp.sort === 'trending' || sp.sort === 'oldest' ? sp.sort : 'latest';
  const page = Math.max(1, parseInt(sp.page || '1', 10) || 1);

  const [category, articlesData, availableFormats] = await Promise.all([
    queryCategoryBySlug(slug),
    queryPublishedArticles({
      category: slug,
      ...(activeFormat !== 'ALL' ? { format: activeFormat } : {}),
      sort,
      page,
      pageSize: 12,
    }),
    queryPublishedFormatsByCategorySlug(slug),
  ]);

  if (!category) {
    notFound();
  }

  const formatFilters =
    availableFormats.length > 1
      ? (['ALL', ...availableFormats] as const)
      : ([...availableFormats] as const);

  function buildUrl(next: { format?: string; sort?: string; page?: number }) {
    const qs = new URLSearchParams();
    const f = next.format ?? activeFormat;
    const s = next.sort ?? sort;
    const p = next.page ?? 1;
    if (f && f !== 'ALL') qs.set('format', f);
    if (s && s !== 'latest') qs.set('sort', s);
    if (p > 1) qs.set('page', String(p));
    const str = qs.toString();
    return `/category/${slug}${str ? `?${str}` : ''}`;
  }

  return (
    <Layout>
      <section className="bg-white border-b border-charcoal-200 py-8 sm:py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-12 h-1 bg-burgundy-500 mb-3 sm:mb-4" />
          <p className="text-xs font-bold uppercase tracking-widest text-navy-500 mb-1.5 sm:mb-2">
            Policy Vertical
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-charcoal-700 mb-2.5 sm:mb-3">
            {category.name}
          </h1>
          {category.description && (
            <p className="text-sm sm:text-lg text-charcoal-400 max-w-3xl leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </section>

      {availableFormats.length > 0 && (
        <section className="bg-cream-100 border-b border-charcoal-200 py-3">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 py-0.5">
              {formatFilters.map((fmt) => {
                const active =
                  activeFormat === fmt || (availableFormats.length === 1 && activeFormat === 'ALL');
                return (
                  <Link
                    key={fmt}
                    href={buildUrl({ format: fmt, page: 1 })}
                    className={`px-3 py-1.5 min-h-[34px] inline-flex items-center text-xs font-semibold uppercase tracking-wider border whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-navy-500 text-white border-navy-500'
                        : 'bg-white text-charcoal-600 border-charcoal-200 hover:border-navy-400'
                    }`}
                  >
                    {fmt === 'ALL' ? 'All Formats' : fmt}
                  </Link>
                );
              })}
            </div>

            {articlesData.total > 1 && (
              <div className="flex items-center gap-2 text-xs shrink-0">
                <span className="text-charcoal-400 font-medium">Sort:</span>
                {(['latest', 'trending', 'oldest'] as const).map((s) => (
                  <Link
                    key={s}
                    href={buildUrl({ sort: s, page: 1 })}
                    className={`px-2.5 py-1.5 border capitalize ${
                      sort === s
                        ? 'bg-charcoal-700 text-white border-charcoal-700'
                        : 'bg-white text-charcoal-600 border-charcoal-200 hover:border-charcoal-400'
                    }`}
                  >
                    {s}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      <section className="py-8 sm:py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
          {articlesData.items.length === 0 ? (
            <div className="bg-white border border-charcoal-200 p-12 text-center">
              <p className="font-serif text-xl text-charcoal-600 mb-2">
                No published dispatches in this view yet.
              </p>
              <p className="text-sm text-charcoal-400 mb-6">
                Try clearing filters or explore other policy verticals from the front page.
              </p>
              <Link href="/" className="btn-outline">
                Return Home
              </Link>
            </div>
          ) : (
            <>
              <ArticleGrid articles={articlesData.items} columns={3} />

              {articlesData.totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  {Array.from({ length: articlesData.totalPages }, (_, i) => i + 1).map((p) => (
                    <Link
                      key={p}
                      href={buildUrl({ page: p })}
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
