import type { Metadata } from 'next';
import { Layout } from '@/components/layout/Layout';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy and data handling practices of The Policy Notebook.',
};

export default function PrivacyPage() {
  return (
    <Layout>
      <section className="py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="w-12 h-1 bg-navy-500 mb-4" />
          <h1 className="font-serif text-4xl font-bold text-charcoal-700 mb-6">Privacy Policy</h1>
          <div className="bg-white border border-charcoal-200 p-8 space-y-5 text-sm text-charcoal-600 leading-relaxed">
            <p>
              <strong>The Policy Notebook</strong> respects reader privacy and collects only the
              information necessary to deliver our newsletter briefings, reader accounts, and
              article discussion features.
            </p>
            <h2 className="font-serif text-xl font-bold text-charcoal-700 pt-2">
              1. Information We Collect
            </h2>
            <p>
              When you subscribe to the weekly briefing, we store your email address. When you
              create a reader account to like or comment on articles, we store your display name,
              email address, and hashed password.
            </p>
            <h2 className="font-serif text-xl font-bold text-charcoal-700 pt-2">
              2. Authentication Cookies
            </h2>
            <p>
              We use essential HTTP-only authentication cookies to maintain signed-in sessions
              safely. We do not sell personal data or run third-party ad tracking networks.
            </p>
            <h2 className="font-serif text-xl font-bold text-charcoal-700 pt-2">
              3. Unsubscribing &amp; Data Deletion
            </h2>
            <p>
              Every newsletter briefing includes a one-click unsubscribe link. You may also contact
              the editorial desk via our Contact page to request removal of your reader account or
              comments.
            </p>
          </div>
        </div>
      </section>
    </Layout>
  );
}
