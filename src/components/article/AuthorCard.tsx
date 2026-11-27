import Link from 'next/link';
import { Globe, ExternalLink } from 'lucide-react';
import type { Author } from '@/types';

export function AuthorCard({ author }: { author: Author }) {
  return (
    <section
      aria-label="About the author"
      className="my-8 sm:my-12 bg-white border border-charcoal-200 p-5 sm:p-8"
    >
      <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
        {author.avatarUrl ? (
          <img
            src={author.avatarUrl}
            alt={author.name}
            className="w-20 h-20 rounded-full object-cover border border-charcoal-200 flex-shrink-0"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-navy-50 border border-navy-100 flex items-center justify-center font-serif text-2xl font-bold text-navy-500 flex-shrink-0">
            {author.name.charAt(0)}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-sans font-bold uppercase tracking-widest text-burgundy-500 mb-1">
            About the Author
          </p>
          <Link href={`/author/${author.slug}`}>
            <h3 className="font-serif text-xl font-bold text-charcoal-700 hover:text-navy-500 transition-colors">
              {author.name}
            </h3>
          </Link>
          {author.designation && (
            <p className="text-sm font-medium text-charcoal-400 mt-0.5 mb-3">
              {author.designation}
            </p>
          )}
          {(author.bio || author.shortBio) && (
            <p className="text-sm text-charcoal-500 leading-relaxed mb-4">
              {author.bio || author.shortBio}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium">
            <Link
              href={`/author/${author.slug}`}
              className="text-navy-500 hover:text-burgundy-500 font-semibold"
            >
              View All Articles →
            </Link>
            {author.twitter && (
              <a
                href={author.twitter}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-charcoal-500 hover:text-navy-500"
              >
                X / Twitter <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {author.linkedin && (
              <a
                href={author.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-charcoal-500 hover:text-navy-500"
              >
                LinkedIn <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {author.website && (
              <a
                href={author.website}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-charcoal-500 hover:text-navy-500"
              >
                <Globe className="w-3 h-3" /> Website
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
