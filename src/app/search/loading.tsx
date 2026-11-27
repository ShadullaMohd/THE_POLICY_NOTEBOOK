import { Layout } from '@/components/layout/Layout';

export default function SearchLoading() {
  return (
    <Layout>
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-10 w-80 max-w-full bg-charcoal-100 animate-pulse" />
        <div className="h-12 w-full max-w-3xl bg-white border border-charcoal-200 animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 bg-white border border-charcoal-200 animate-pulse" />
          ))}
        </div>
      </div>
    </Layout>
  );
}
