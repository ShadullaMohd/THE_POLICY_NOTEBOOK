import Link from 'next/link';
import { Clock } from 'lucide-react';
import type { ArticleSummary } from '@/types';
import { formatIndianDate } from '@/lib/helpers';
import { FormatBadge } from '@/components/article/FormatBadge';
import { EditorialImage } from '@/components/ui/EditorialImage';

export function ArticleCard({
  article,
  size = 'medium',
  showExcerpt = true,
}: {
  article: ArticleSummary;
  size?: 'large' | 'medium' | 'compact' | 'list';
  showExcerpt?: boolean;
}) {
  const dateLabel = formatIndianDate(article.publishedAt || article.createdAt);

  if (size === 'list') {
    return (
      <article className="py-4 border-b border-charcoal-100 last:border-b-0 group">
        <div className="flex items-center gap-2 mb-1.5">
          <FormatBadge format={article.format} variant="subtle" />
          <Link
            href={`/category/${article.category.slug}`}
            className="text-[11px] font-semibold uppercase tracking-wider text-navy-500 hover:text-burgundy-500"
          >
            {article.category.name}
          </Link>
        </div>
        <Link href={`/article/${article.slug}`}>
          <h3 className="font-serif text-lg font-semibold text-charcoal-700 group-hover:text-navy-500 transition-colors leading-snug">
            {article.title}
          </h3>
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-charcoal-400">
          <Link
            href={`/author/${article.author.slug}`}
            className="font-medium text-charcoal-600 hover:text-navy-500"
          >
            {article.author.name}
          </Link>
          {dateLabel && (
            <>
              <span>•</span>
              <span>{dateLabel}</span>
            </>
          )}
          {article.readingTime && (
            <>
              <span>•</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {article.readingTime} min read
              </span>
            </>
          )}
        </div>
      </article>
    );
  }

  if (size === 'compact') {
    return (
      <article className="editorial-card p-3.5 sm:p-4 flex gap-3 sm:gap-4 group">
        <Link
          href={`/article/${article.slug}`}
          className="w-20 h-20 sm:w-28 sm:h-24 flex-shrink-0 overflow-hidden bg-charcoal-50"
        >
          <EditorialImage
            src={article.featuredImage}
            alt={article.title}
            className="w-full h-full group-hover:scale-[1.02] transition-transform duration-300"
          />
        </Link>
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <FormatBadge format={article.format} variant="subtle" />
              <Link
                href={`/category/${article.category.slug}`}
                className="text-[11px] font-semibold uppercase tracking-wider text-charcoal-400 hover:text-navy-500 truncate"
              >
                {article.category.name}
              </Link>
            </div>
            <Link href={`/article/${article.slug}`}>
              <h3 className="editorial-card-title font-serif text-base sm:text-lg font-semibold text-charcoal-700 leading-snug line-clamp-2">
                {article.title}
              </h3>
            </Link>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-charcoal-400">
            <Link href={`/author/${article.author.slug}`} className="hover:text-navy-500 font-medium">
              {article.author.name}
            </Link>
            {dateLabel && (
              <>
                <span>•</span>
                <span>{dateLabel}</span>
              </>
            )}
          </div>
        </div>
      </article>
    );
  }

  const isLarge = size === 'large';

  return (
    <article className="editorial-card flex flex-col h-full group">
      <Link
        href={`/article/${article.slug}`}
        className={`block overflow-hidden bg-charcoal-50 ${isLarge ? 'aspect-[16/9]' : 'aspect-[16/10]'}`}
      >
        <EditorialImage
          src={article.featuredImage}
          alt={article.title}
          className="w-full h-full group-hover:scale-[1.02] transition-transform duration-300"
        />
      </Link>
      <div className={`flex-1 flex flex-col justify-between ${isLarge ? 'p-5 sm:p-7' : 'p-4 sm:p-5'}`}>
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2.5 sm:mb-3">
            <FormatBadge format={article.format} variant="subtle" />
            <Link
              href={`/category/${article.category.slug}`}
              className="text-[11px] font-semibold uppercase tracking-widest text-navy-500 hover:text-burgundy-500"
            >
              {article.category.name}
            </Link>
          </div>

          <Link href={`/article/${article.slug}`}>
            <h3
              className={`editorial-card-title font-serif font-bold text-charcoal-700 leading-snug ${
                isLarge ? 'text-xl sm:text-3xl mb-2.5 sm:mb-3' : 'text-lg sm:text-xl mb-2'
              }`}
            >
              {article.title}
            </h3>
          </Link>

          {showExcerpt && (article.excerpt || article.subtitle) && (
            <p
              className={`text-charcoal-400 leading-relaxed ${
                isLarge ? 'text-sm sm:text-base line-clamp-3 mb-4 sm:mb-5' : 'text-sm line-clamp-3 mb-4'
              }`}
            >
              {article.excerpt || article.subtitle}
            </p>
          )}
        </div>

        <div className="pt-3 border-t border-charcoal-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-xs text-charcoal-400">
          <div className="flex items-center gap-2 min-w-0">
            {article.author.avatarUrl && (
              <img
                src={article.author.avatarUrl}
                alt={article.author.name}
                className="w-6 h-6 rounded-full object-cover border border-charcoal-200 shrink-0"
              />
            )}
            <Link
              href={`/author/${article.author.slug}`}
              className="font-medium text-charcoal-600 hover:text-navy-500 truncate"
            >
              {article.author.name}
            </Link>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {dateLabel && <span>{dateLabel}</span>}
            {article.readingTime && (
              <>
                <span>•</span>
                <span>{article.readingTime} min</span>
              </>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
