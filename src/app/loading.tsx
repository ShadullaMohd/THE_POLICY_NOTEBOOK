import { Layout } from '@/components/layout/Layout';

export default function HomeLoading() {
  return (
    <Layout>
      <section className="border-b border-charcoal-200 bg-white">
        <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 aspect-[16/9] min-h-[340px] bg-charcoal-100 animate-pulse" />
            <div className="lg:col-span-4 space-y-4">
              <div className="h-5 w-40 bg-charcoal-100 animate-pulse" />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-cream-100 animate-pulse" />
              ))}
            </div>
          </div>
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
