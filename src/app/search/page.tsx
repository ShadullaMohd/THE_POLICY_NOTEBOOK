import { Suspense } from 'react';
import type { Metadata } from 'next';
import { Layout } from '@/components/layout/Layout';
import { SearchPageClient } from '@/components/ui/SearchPageClient';
import { queryCategories, queryTags } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Search & Archive',
  description: 'Search policy briefs, explainers, reporting, and commentary in The Policy Notebook.',
};

export default async function SearchPage() {
  const [categories, tags] = await Promise.all([queryCategories(), queryTags()]);

  return (
    <Layout>
      <Suspense
        fallback={
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-12 text-sm text-charcoal-400">
            Loading archive search...
          </div>
        }
      >
        <SearchPageClient categories={categories} tags={tags} />
      </Suspense>
    </Layout>
  );
}
