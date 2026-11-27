import { Layout } from '@/components/layout/Layout';

export default function ArticleLoading() {
  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-4 w-32 bg-charcoal-100 animate-pulse" />
        <div className="h-12 w-full bg-charcoal-100 animate-pulse" />
        <div className="h-6 w-3/4 bg-cream-100 animate-pulse" />
        <div className="aspect-[16/9] w-full bg-charcoal-100 animate-pulse" />
        <div className="space-y-3 pt-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-4 w-full bg-cream-100 animate-pulse" />
          ))}
        </div>
      </div>
    </Layout>
  );
}
