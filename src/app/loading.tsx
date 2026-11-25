export default function PublicLoading() {
  return (
    <div className="min-h-screen bg-cream-50">
      <div className="h-1 bg-navy-500 animate-pulse" />
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="h-80 bg-charcoal-100 animate-pulse border border-charcoal-200" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 bg-white border border-charcoal-200 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
