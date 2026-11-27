import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldCheck, BookMarked, CheckCircle2 } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';

export const metadata: Metadata = {
  title: 'Editorial Standards & Ethics',
  description:
    'Corrections policy, source verification rules, and editorial independence standards at The Policy Notebook.',
};

export default function EditorialStandardsPage() {
  return (
    <Layout>
      <section className="bg-white border-b border-charcoal-200 py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-12 h-1 bg-navy-500 mb-4 sm:mb-5" />
          <p className="text-xs font-bold uppercase tracking-widest text-burgundy-500 mb-2">
            Newsroom Charter
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal-700 mb-3 sm:mb-4">
            Editorial Standards &amp; Corrections Policy
          </h1>
          <p className="text-sm sm:text-base text-charcoal-500 leading-relaxed">
            Public trust depends on transparent sourcing, factual accuracy, and visible separation
            between news reporting, empirical research, and signed opinion.
          </p>
        </div>
      </section>

      <section className="py-8 sm:py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5 sm:space-y-6">
          <div className="bg-white border border-charcoal-200 p-5 sm:p-8">
            <div className="flex items-center gap-2.5 text-navy-500 font-bold text-xs uppercase tracking-widest mb-3">
              <ShieldCheck className="w-4 h-4" />
              <span>Primary Documentation</span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-charcoal-700 mb-3">
              Citation &amp; Evidence Verification
            </h2>
            <p className="text-sm text-charcoal-600 leading-relaxed">
              Every research brief and policy analysis links directly to primary statutes, Gazette
              notifications, RBI/MOSPI statistical releases, or peer-reviewed scholarship wherever
              digitally available. Secondary summaries are cross-checked against original documents
              prior to publication.
            </p>
          </div>

          <div className="bg-white border border-charcoal-200 p-8">
            <div className="flex items-center gap-2.5 text-burgundy-500 font-bold text-xs uppercase tracking-widest mb-3">
              <BookMarked className="w-4 h-4" />
              <span>Format Labels</span>
            </div>
            <h2 className="font-serif text-2xl font-bold text-charcoal-700 mb-3">
              Clear Separation of Fact and Commentary
            </h2>
            <ul className="space-y-2.5 text-sm text-charcoal-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" />
                <span>
                  <strong>News &amp; Explainers:</strong> Objective accounts of legislative
                  developments, policy mechanisms, and verified events.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" />
                <span>
                  <strong>Analysis &amp; Research:</strong> Structured evaluations supported by
                  explicit research questions, methodologies, and policy takeaways.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-navy-500 mt-0.5 shrink-0" />
                <span>
                  <strong>Opinion:</strong> Signed arguments representing the analytical perspective
                  of the author rather than an institutional position.
                </span>
              </li>
            </ul>
          </div>

          <div className="bg-white border border-charcoal-200 p-8">
            <h2 className="font-serif text-2xl font-bold text-charcoal-700 mb-3">
              Corrections &amp; Updates
            </h2>
            <p className="text-sm text-charcoal-600 leading-relaxed mb-4">
              When material errors of fact, attribution, or statistical interpretation occur, we
              amend the dispatch promptly and note substantive post-publication revisions. To flag
              a correction or request a clarification, please{' '}
              <Link href="/contact" className="text-navy-500 underline font-medium">
                contact the editorial desk
              </Link>
              .
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
