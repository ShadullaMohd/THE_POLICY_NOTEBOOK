import Link from 'next/link';
import { Clock, TrendingUp } from 'lucide-react';
import type { ArticleSummary } from '@/types';
import { formatIndianDate } from '@/lib/helpers';
import { FormatBadge } from '@/components/article/FormatBadge';
import { EditorialImage } from '@/components/ui/EditorialImage';

export function LeadStory({
  article,
  trendingArticles = [],
}: {
  article: ArticleSummary;
  trendingArticles?: ArticleSummary[];
}) {
  const dateLabel = formatIndianDate(article.publishedAt || article.createdAt);

  return (
    <section className="border-b border-charcoal-200 bg-white">
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className={trendingArticles.length > 0 ? 'lg:col-span-8' : 'lg:col-span-12'}>
            <Link
              href={`/article/${article.slug}`}
              className="group relative block overflow-hidden bg-charcoal-900 sm:bg-charcoal-800 sm:aspect-[16/9] sm:min-h-[340px]"
            >
              <div className="aspect-[16/10] sm:aspect-auto sm:h-full w-full overflow-hidden">
                <EditorialImage
                  src={article.featuredImage}
                  alt={article.title}
                  priority
                  className="w-full h-full object-cover sm:opacity-85 group-hover:scale-[1.015] transition-transform duration-500"
                />
              </div>
              <div className="hidden sm:block sm:absolute sm:inset-0 sm:bg-gradient-to-t sm:from-charcoal-900/95 sm:via-charcoal-900/55 sm:to-transparent" />

              <div className="p-5 sm:p-8 lg:p-10 sm:absolute sm:inset-x-0 sm:bottom-0 text-white bg-charcoal-900 sm:bg-transparent">
                <div className="flex flex-wrap items-center gap-2.5 mb-2.5 sm:mb-3">
                  <FormatBadge format={article.format} />
                  <span className="text-xs font-semibold uppercase tracking-widest text-cream-200 border-l border-white/30 pl-2.5">
                    {article.category.name}
                  </span>
                </div>

                <h1 className="font-serif text-2xl sm:text-4xl lg:text-[2.75rem] font-bold leading-[1.18] sm:leading-[1.14] tracking-tight text-white group-hover:text-cream-200 transition-colors mb-2.5 sm:mb-3">
                  {article.title}
                </h1>

                {(article.excerpt || article.subtitle) && (
                  <p className="text-sm sm:text-base text-charcoal-100 max-w-2xl leading-relaxed line-clamp-2 mb-4">
                    {article.excerpt || article.subtitle}
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 text-xs sm:text-sm text-charcoal-200">
                  {article.author.avatarUrl && (
                    <img
                      src={article.author.avatarUrl}
                      alt={article.author.name}
                      className="w-7 h-7 rounded-full object-cover border border-white/30"
                    />
                  )}
                  <span className="font-semibold text-white">{article.author.name}</span>
                  {dateLabel && (
                    <>
                      <span className="text-white/40">•</span>
                      <span>{dateLabel}</span>
                    </>
                  )}
                  {article.readingTime && (
                    <>
                      <span className="text-white/40">•</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {article.readingTime} min read
                      </span>
                    </>
                  )}
                </div>
              </div>
            </Link>
          </div>

          {trendingArticles.length > 0 && (
            <aside className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-charcoal-200 pt-6 lg:pt-0 lg:pl-8 flex flex-col justify-start">
              <div>
                <div className="flex items-center gap-2 border-b border-charcoal-200 pb-3 mb-4">
                  <TrendingUp className="w-4 h-4 text-burgundy-500" />
                  <h2 className="text-xs font-sans font-bold uppercase tracking-widest text-charcoal-700">
                    Trending &amp; Key Briefings
                  </h2>
                </div>
                <div className="divide-y divide-charcoal-100">
                  {trendingArticles.slice(0, 4).map((item, idx) => (
                    <article key={item.id} className="py-4 sm:py-3.5 first:pt-0 last:pb-0 group">
                      <div className="flex gap-3.5">
                        <span className="font-serif text-2xl font-bold text-charcoal-200 group-hover:text-burgundy-500 transition-colors leading-none">
                          0{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className="text-[10px] font-semibold uppercase tracking-widest text-burgundy-500">
                              {item.category.name}
                            </span>
                            <span className="text-charcoal-300">•</span>
                            <span className="text-[10px] uppercase tracking-wider text-navy-500 font-semibold">
                              {item.format}
                            </span>
                          </div>
                          <Link href={`/article/${item.slug}`}>
                            <h3 className="font-serif text-base font-semibold text-charcoal-700 group-hover:text-navy-500 leading-snug">
                              {item.title}
                            </h3>
                          </Link>
                          <p className="text-xs text-charcoal-400 mt-1.5">
                            {item.author.name}
                            {item.readingTime ? ` • ${item.readingTime} min read` : ''}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
