import Link from 'next/link';
import type { ArticleSummary } from '@/types';
import { formatIndianDate } from '@/lib/helpers';
import { SectionHeader } from './SectionHeader';

export function OpinionSection({ articles }: { articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;

  return (
    <section className="py-14 bg-white border-y border-charcoal-200">
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Opinion & Perspectives"
          subtitle="Reasoned arguments and expert commentary on constitutional, economic, and strategic questions."
          viewAllTo="/category/opinion"
          accent="burgundy"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {articles.slice(0, 3).map((article) => (
            <article
              key={article.id}
              className="border-t-2 border-burgundy-500 pt-5 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center gap-3.5 mb-4">
                  {article.author.avatarUrl ? (
                    <img
                      src={article.author.avatarUrl}
                      alt={article.author.name}
                      className="w-12 h-12 rounded-full object-cover border border-charcoal-200"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-burgundy-50 text-burgundy-600 flex items-center justify-center font-serif font-bold text-lg border border-burgundy-100">
                      {article.author.name.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <Link
                      href={`/author/${article.author.slug}`}
                      className="font-sans text-sm font-semibold text-charcoal-700 hover:text-navy-500 block truncate"
                    >
                      {article.author.name}
                    </Link>
                    {article.author.designation && (
                      <p className="text-xs text-charcoal-400 truncate">
                        {article.author.designation}
                      </p>
                    )}
                  </div>
                </div>

                <Link href={`/article/${article.slug}`}>
                  <h3 className="font-serif text-xl font-bold text-charcoal-700 group-hover:text-navy-500 leading-snug mb-3">
                    {article.title}
                  </h3>
                </Link>

                {(article.excerpt || article.subtitle) && (
                  <blockquote className="font-serif italic text-charcoal-500 text-sm leading-relaxed border-l-2 border-burgundy-200 pl-3.5 mb-4">
                    “{article.excerpt || article.subtitle}”
                  </blockquote>
                )}
              </div>

              <div className="pt-3 border-t border-charcoal-100 flex items-center justify-between text-xs text-charcoal-400">
                <span>{formatIndianDate(article.publishedAt || article.createdAt)}</span>
                <Link
                  href={`/article/${article.slug}`}
                  className="font-semibold text-burgundy-500 hover:text-navy-500 uppercase tracking-wider text-[11px]"
                >
                  Read Essay →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
