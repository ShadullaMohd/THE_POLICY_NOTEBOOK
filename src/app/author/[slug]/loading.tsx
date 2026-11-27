import { Layout } from '@/components/layout/Layout';

export default function AuthorLoading() {
  return (
    <Layout>
      <section className="bg-white border-b border-charcoal-200 py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 flex gap-6 items-start">
          <div className="w-24 h-24 rounded-full bg-charcoal-100 animate-pulse shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-8 w-56 bg-charcoal-100 animate-pulse" />
            <div className="h-4 w-80 max-w-full bg-cream-100 animate-pulse" />
          </div>
        </div>
      </section>
      <section className="py-12">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-white border border-charcoal-200 animate-pulse" />
          ))}
        </div>
      </section>
    </Layout>
  );
}
