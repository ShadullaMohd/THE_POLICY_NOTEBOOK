import type { ArticleSummary } from '@/types';
import { ArticleCard } from './ArticleCard';

export function ArticleGrid({
  articles,
  columns = 3,
  cardSize = 'medium',
}: {
  articles: ArticleSummary[];
  columns?: 2 | 3 | 4;
  cardSize?: 'medium' | 'compact';
}) {
  const gridCols =
    columns === 2
      ? 'grid-cols-1 md:grid-cols-2'
      : columns === 4
        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
        : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3';

  return (
    <div className={`grid ${gridCols} gap-6`}>
      {articles.map((article) => (
        <ArticleCard key={article.id} article={article} size={cardSize} />
      ))}
    </div>
  );
}
