import Link from 'next/link';
import { Layout } from '@/components/layout/Layout';
import { LeadStory } from '@/components/home/LeadStory';
import { SectionHeader } from '@/components/home/SectionHeader';
import { ArticleGrid } from '@/components/home/ArticleGrid';
import { OpinionSection } from '@/components/home/OpinionSection';
import { NewsletterCTA } from '@/components/home/NewsletterCTA';
import { queryHomepageData } from '@/lib/queries';

export const revalidate = 60;

export default async function HomePage() {
  const { latest, highlighted, categories } = await queryHomepageData();

  const leadArticle =
    highlighted.find((a) => a.isFeatured) || highlighted[0] || latest[0] || null;
  const excludeIds = new Set<string>(leadArticle ? [leadArticle.id] : []);

  const trendingPool = [
    ...highlighted.filter((a) => a.isTrending && !excludeIds.has(a.id)),
    ...latest.filter((a) => !excludeIds.has(a.id)),
  ];
  const trendingList = trendingPool
    .filter((item, idx, arr) => arr.findIndex((x) => x.id === item.id) === idx)
    .slice(0, 4);

  const latestGrid = latest.filter((a) => !excludeIds.has(a.id)).slice(0, 6);
  latestGrid.forEach((a) => excludeIds.add(a.id));

  const explainersAndResearch = latest
    .filter((a) => a.format === 'RESEARCH' || a.format === 'EXPLAINER')
    .slice(0, 3);

  const opinionFromCategory = latest.filter((a) => a.category.slug === 'opinion');
  const opinionArticles = (
    opinionFromCategory.length > 0
      ? opinionFromCategory
      : latest.filter((a) => a.format === 'OPINION')
  ).slice(0, 3);

  return (
    <Layout>
      {leadArticle ? (
        <LeadStory article={leadArticle} trendingArticles={trendingList} />
      ) : (
        <section className="py-12 sm:py-20 bg-white border-b border-charcoal-200">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-burgundy-500 mb-3">
              The Policy Notebook
            </p>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-charcoal-700 mb-4 leading-tight">
              Independent Policy Research &amp; Analysis
            </h1>
            <p className="text-sm sm:text-base text-charcoal-400 max-w-xl mx-auto mb-7 leading-relaxed">
              Our newsroom is preparing its upcoming edition of policy dispatches, explainers, and
              empirical analysis. Subscribe below to receive new briefings as they publish.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <a href="#newsletter" className="btn-primary w-full sm:w-auto px-6 py-3">
                Subscribe for Updates
              </a>
              <Link href="/about" className="btn-outline w-full sm:w-auto px-6 py-3">
                About the Publication
              </Link>
            </div>
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className="bg-cream-100 border-b border-charcoal-200 py-3.5 sm:py-4">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              <span className="text-[11px] font-bold uppercase tracking-widest text-charcoal-400 mr-2 shrink-0">
                Policy Verticals:
              </span>
              {categories.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/category/${cat.slug}`}
                  className="px-3.5 py-1.5 bg-white border border-charcoal-200 text-xs font-medium text-charcoal-600 hover:border-navy-500 hover:text-navy-500 whitespace-nowrap transition-colors shrink-0"
                >
                  {cat.name}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {latestGrid.length > 0 && (
        <section className="py-8 sm:py-12">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title="Latest Dispatches"
              subtitle="Recent policy briefs, legislative trackers, and analytical reporting from across India."
              viewAllTo="/search"
              viewAllLabel="Explore Archive"
            />
            <ArticleGrid articles={latestGrid} columns={3} />
          </div>
        </section>
      )}

      {explainersAndResearch.length > 0 && (
        <section className="py-8 sm:py-12 bg-cream-100 border-t border-charcoal-200">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
            <SectionHeader
              title="Explainers & Research Briefs"
              subtitle="In-depth empirical studies, institutional backgrounders, and regulatory deep dives."
              viewAllTo="/search?format=RESEARCH"
              viewAllLabel="All Research"
              accent="navy"
            />
            <ArticleGrid articles={explainersAndResearch} columns={3} />
          </div>
        </section>
      )}

      <OpinionSection articles={opinionArticles} />

      <NewsletterCTA />
    </Layout>
  );
}
