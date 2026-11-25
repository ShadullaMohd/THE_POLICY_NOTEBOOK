import type { Metadata } from 'next';
import { Layout } from '@/components/layout/Layout';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'Terms of use and content licensing guidelines for The Policy Notebook.',
};

export default function TermsPage() {
  return (
    <Layout>
      <section className="py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-12 h-1 bg-burgundy-500 mb-4" />
          <h1 className="font-serif text-4xl font-bold text-charcoal-700 mb-6">Terms of Use</h1>
          <div className="bg-white border border-charcoal-200 p-8 space-y-5 text-sm text-charcoal-600 leading-relaxed">
            <p>
              By accessing <strong>The Policy Notebook</strong>, you agree to use our articles,
              research briefs, and discussion spaces responsibly and lawfully.
            </p>
            <h2 className="font-serif text-xl font-bold text-charcoal-700 pt-2">
              1. Fair Citation &amp; Attribution
            </h2>
            <p>
              Short excerpts and academic citations are welcome with clear attribution and a link to
              the original dispatch. Full republication without prior written permission is not
              permitted.
            </p>
            <h2 className="font-serif text-xl font-bold text-charcoal-700 pt-2">
              2. Reader Discussion Conduct
            </h2>
            <p>
              Reader comments are intended for constructive policy debate. Abuse, spam, or
              harassment may be moderated or removed by the editorial team.
            </p>
            <h2 className="font-serif text-xl font-bold text-charcoal-700 pt-2">
              3. Informational Purpose
            </h2>
            <p>
              Policy briefs and economic commentary published here are for informational and
              academic discussion only and do not constitute legal or investment advice.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
