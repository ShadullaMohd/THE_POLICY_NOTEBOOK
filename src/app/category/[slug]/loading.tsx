import { Layout } from '@/components/layout/Layout';

export default function CategoryLoading() {
  return (
    <Layout>
      <section className="bg-white border-b border-charcoal-200 py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <div className="w-12 h-1 bg-burgundy-200" />
          <div className="h-4 w-28 bg-charcoal-100 animate-pulse" />
          <div className="h-10 w-64 bg-charcoal-100 animate-pulse" />
          <div className="h-5 w-96 max-w-full bg-cream-100 animate-pulse" />
        </div>
      </section>
      <section className="bg-cream-100 border-b border-charcoal-200 py-3.5">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-8 w-24 bg-white border border-charcoal-200 animate-pulse" />
          ))}
        </div>
      </section>
      <section className="py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-72 bg-white border border-charcoal-200 animate-pulse" />
          ))}
        </div>
      </section>
    </Layout>
  );
}
