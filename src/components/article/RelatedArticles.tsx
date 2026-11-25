import type { ArticleSummary } from '@/types';
import { ArticleCard } from '@/components/home/ArticleCard';
import { SectionHeader } from '@/components/home/SectionHeader';

export function RelatedArticles({ articles }: { articles: ArticleSummary[] }) {
  if (!articles || articles.length === 0) return null;

  return (
    <section className="py-12 border-t border-charcoal-200 bg-white">
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader
          title="Related Reading"
          subtitle="Further reporting and analysis from this policy vertical."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {articles.map((article) => (
            <ArticleCard key={article.id} article={article} size="medium" />
          ))}
        </div>
      </div>
    </section>
  );
}
