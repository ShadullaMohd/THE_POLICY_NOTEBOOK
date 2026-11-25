export default function ArticleLoading() {
  return (
    <div className="min-h-screen bg-cream-50">
      <div className="h-1 bg-navy-500 animate-pulse" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <div className="h-4 w-32 bg-charcoal-200 animate-pulse" />
        <div className="h-12 w-3/4 bg-charcoal-200 animate-pulse" />
        <div className="h-6 w-1/2 bg-charcoal-100 animate-pulse" />
        <div className="h-96 bg-charcoal-100 animate-pulse border border-charcoal-200 mt-8" />
      </div>
    </div>
  );
}
