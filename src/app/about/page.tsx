import type { Metadata } from 'next';
import Link from 'next/link';
import { Layout } from '@/components/layout/Layout';
import { NewsletterCTA } from '@/components/home/NewsletterCTA';
import { queryActiveAuthors } from '@/lib/queries';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'About The Policy Notebook',
  description:
    'Learn about our editorial mission, methodology, and independent Indian public policy coverage.',
};

export default async function AboutPage() {
  const authors = await queryActiveAuthors();

  return (
    <Layout>
      <section className="bg-white border-b border-charcoal-200 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-12 h-1 bg-burgundy-500 mb-4 sm:mb-5" />
          <p className="text-xs font-bold uppercase tracking-widest text-navy-500 mb-2">
            About the Publication
          </p>
          <h1 className="font-serif text-3xl sm:text-5xl font-bold text-charcoal-700 leading-tight mb-4 sm:mb-5">
            Evidence-Driven Journalism for Indian Public Policy
          </h1>
          <p className="text-base sm:text-lg text-charcoal-500 leading-relaxed">
            <strong>The Policy Notebook</strong> is an independent digital publication dedicated to
            rigorous policy analysis, legislative explainers, macroeconomic reporting, and strategic
            research across India and the Indo-Pacific.
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8 text-charcoal-600 leading-relaxed">
          <div className="bg-white border border-charcoal-200 p-5 sm:p-8 space-y-4">
            <h2 className="font-serif text-2xl font-bold text-charcoal-700">What We Publish</h2>
            <p>
              Complex governance questions rarely fit inside breaking-news headlines. Our dispatches
              combine primary statutory texts, budget documents, parliamentary committee records,
              and empirical datasets to trace how public decisions affect institutions and citizens.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3">
              <div className="p-4 bg-cream-50 border border-charcoal-100">
                <h3 className="font-serif font-bold text-charcoal-700 mb-1">Policy Briefs</h3>
                <p className="text-sm text-charcoal-500">
                  Structured evaluations of draft bills, regulatory consultations, and fiscal policy.
                </p>
              </div>
              <div className="p-4 bg-cream-50 border border-charcoal-100">
                <h3 className="font-serif font-bold text-charcoal-700 mb-1">Explainers</h3>
                <p className="text-sm text-charcoal-500">
                  Clear institutional guides unpackaging constitutional debates and technical reform.
                </p>
              </div>
            </div>
          </div>

          {authors.length > 0 && (
            <div>
              <h2 className="font-serif text-2xl font-bold text-charcoal-700 mb-6">
                Editorial &amp; Research Team
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {authors.map((author) => (
                  <Link
                    key={author.id}
                    href={`/author/${author.slug}`}
                    className="bg-white border border-charcoal-200 p-5 flex items-start gap-4 hover:border-navy-400 transition-colors"
                  >
                    {author.avatarUrl ? (
                      <img
                        src={author.avatarUrl}
                        alt={author.name}
                        className="w-14 h-14 rounded-full object-cover border border-charcoal-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-navy-50 text-navy-600 flex items-center justify-center font-serif text-xl font-bold shrink-0">
                        {author.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="font-serif text-lg font-bold text-charcoal-700 truncate">
                        {author.name}
                      </h3>
                      {author.designation && (
                        <p className="text-xs font-medium text-burgundy-500 mb-1.5">
                          {author.designation}
                        </p>
                      )}
                      {author.shortBio && (
                        <p className="text-xs text-charcoal-400 line-clamp-2">{author.shortBio}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      <NewsletterCTA />
    </Layout>
  );
}
