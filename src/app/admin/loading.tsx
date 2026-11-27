export default function AdminLoading() {
  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="h-10 w-64 bg-charcoal-100 animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="h-28 bg-white border border-charcoal-200 animate-pulse" />
        ))}
      </div>
      <div className="h-64 bg-white border border-charcoal-200 animate-pulse" />
    </div>
  );
}
