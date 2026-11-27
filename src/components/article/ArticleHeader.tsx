import Link from 'next/link';
import { Calendar, Clock, RefreshCw } from 'lucide-react';
import type { Article } from '@/types';
import { formatIndianDate } from '@/lib/helpers';
import { FormatBadge } from './FormatBadge';
import { ShareButtons } from './ShareButtons';

export function ArticleHeader({ article }: { article: Article }) {
  const publishedLabel = formatIndianDate(article.publishedAt || article.createdAt);
  const updatedLabel =
    article.lastEditedAt &&
    article.publishedAt &&
    new Date(article.lastEditedAt).getTime() - new Date(article.publishedAt).getTime() > 3600_000
      ? formatIndianDate(article.lastEditedAt)
      : null;

  return (
    <header className="max-w-4xl mx-auto pt-6 sm:pt-8 pb-6 sm:pb-8">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 mb-3 sm:mb-4">
        <FormatBadge format={article.format} />
        <Link
          href={`/category/${article.category.slug}`}
          className="text-xs font-sans font-bold uppercase tracking-widest text-navy-500 hover:text-burgundy-500 transition-colors"
        >
          {article.category.name}
        </Link>
      </div>

      <h1 className="font-serif text-[1.75rem] sm:text-4xl lg:text-[2.85rem] font-bold text-charcoal-700 leading-[1.2] sm:leading-[1.15] tracking-tight mb-3 sm:mb-4">
        {article.title}
      </h1>

      {article.subtitle && (
        <p className="font-sans text-base sm:text-xl text-charcoal-400 leading-relaxed mb-5 sm:mb-6">
          {article.subtitle}
        </p>
      )}

      <div className="border-y border-charcoal-200 py-4 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          {article.author.avatarUrl ? (
            <img
              src={article.author.avatarUrl}
              alt={article.author.name}
              className="w-11 h-11 rounded-full object-cover border border-charcoal-200 shrink-0"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-navy-50 text-navy-600 flex items-center justify-center font-serif font-bold text-lg border border-navy-100 shrink-0">
              {article.author.name.charAt(0)}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-x-2 gap-y-0.5 flex-wrap">
              <span className="text-xs text-charcoal-400">By</span>
              <Link
                href={`/author/${article.author.slug}`}
                className="font-sans text-sm font-semibold text-charcoal-700 hover:text-navy-500"
              >
                {article.author.name}
              </Link>
              {article.author.designation && (
                <span className="text-xs text-charcoal-400 hidden sm:inline">
                  — {article.author.designation}
                </span>
              )}
            </div>
            {article.author.designation && (
              <p className="text-xs text-charcoal-400 sm:hidden mt-0.5 line-clamp-1">
                {article.author.designation}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-charcoal-400 mt-1">
              {publishedLabel && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Published {publishedLabel}
                </span>
              )}
              {updatedLabel && (
                <span className="inline-flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" />
                  Updated {updatedLabel}
                </span>
              )}
              {article.readingTime && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {article.readingTime} min read
                </span>
              )}
            </div>
          </div>
        </div>

        <ShareButtons title={article.title} />
      </div>
    </header>
  );
}
