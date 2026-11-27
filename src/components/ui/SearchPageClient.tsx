'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { ArticleGrid } from '@/components/home/ArticleGrid';
import type { ArticleFormat, ArticleSummary, Category, PaginatedResponse, Tag } from '@/types';

export function SearchPageClient({
  categories,
  tags,
  availableFormats,
}: {
  categories: Category[];
  tags: Tag[];
  availableFormats: ArticleFormat[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialQ = searchParams.get('q') || '';
  const initialCat = searchParams.get('category') || '';
  const initialTag = searchParams.get('tag') || '';
  const initialFormat = searchParams.get('format') || '';
  const initialPage = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [queryInput, setQueryInput] = useState(initialQ);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  const [selectedTag, setSelectedTag] = useState(initialTag);
  const [selectedFormat, setSelectedFormat] = useState(initialFormat);
  const [page, setPage] = useState(initialPage);

  const [results, setResults] = useState<PaginatedResponse<ArticleSummary> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setQueryInput(searchParams.get('q') || '');
    setSelectedCategory(searchParams.get('category') || '');
    setSelectedTag(searchParams.get('tag') || '');
    setSelectedFormat(searchParams.get('format') || '');
    setPage(Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1));
  }, [searchParams]);

  const fetchResults = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (initialQ) qs.set('search', initialQ);
      if (initialCat) qs.set('category', initialCat);
      if (initialTag) qs.set('tag', initialTag);
      if (initialFormat) qs.set('format', initialFormat);
      qs.set('page', String(initialPage));
      qs.set('pageSize', '12');

      const res = await apiGet<PaginatedResponse<ArticleSummary>>(`/api/articles?${qs.toString()}`);
      setResults(res);
    } catch {
      setResults({ items: [], total: 0, page: 1, pageSize: 12, totalPages: 1 });
    } finally {
      setLoading(false);
    }
  }, [initialQ, initialCat, initialTag, initialFormat, initialPage]);

  useEffect(() => {
    fetchResults();
  }, [fetchResults]);

  const pushFilters = (overrides: {
    q?: string;
    category?: string;
    tag?: string;
    format?: string;
    page?: number;
  }) => {
    const qs = new URLSearchParams();
    const q = overrides.q !== undefined ? overrides.q : queryInput;
    const cat = overrides.category !== undefined ? overrides.category : selectedCategory;
    const t = overrides.tag !== undefined ? overrides.tag : selectedTag;
    const fmt = overrides.format !== undefined ? overrides.format : selectedFormat;
    const p = overrides.page !== undefined ? overrides.page : 1;

    if (q.trim()) qs.set('q', q.trim());
    if (cat) qs.set('category', cat);
    if (t) qs.set('tag', t);
    if (fmt) qs.set('format', fmt);
    if (p > 1) qs.set('page', String(p));

    const str = qs.toString();
    router.push(`/search${str ? `?${str}` : ''}`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    pushFilters({ page: 1 });
  };

  const handleClear = () => {
    setQueryInput('');
    setSelectedCategory('');
    setSelectedTag('');
    setSelectedFormat('');
    router.push('/search');
  };

  return (
    <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="max-w-3xl mb-8 sm:mb-10">
        <p className="text-xs font-bold uppercase tracking-widest text-burgundy-500 mb-2">
          Editorial Archive
        </p>
        <h1 className="font-serif text-2xl sm:text-4xl font-bold text-charcoal-700 mb-4">
          Search Dispatches &amp; Research
        </h1>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              placeholder="Search titles, authors, topics..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
            />
          </div>
          <button type="submit" className="btn-primary px-6 py-2.5">
            Search
          </button>
        </form>
      </div>

      {(categories.length > 0 || tags.length > 0 || availableFormats.length > 0) && (
        <div className="bg-white border border-charcoal-200 p-4 mb-8 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          {categories.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-400 mb-1">
                Category
              </label>
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  pushFilters({ category: e.target.value, page: 1 });
                }}
                className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {tags.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-400 mb-1">
                Topic Tag
              </label>
              <select
                value={selectedTag}
                onChange={(e) => {
                  setSelectedTag(e.target.value);
                  pushFilters({ tag: e.target.value, page: 1 });
                }}
                className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
              >
                <option value="">All Topics</option>
                {tags.map((t) => (
                  <option key={t.id} value={t.slug}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {availableFormats.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-charcoal-400 mb-1">
                Format
              </label>
              <select
                value={selectedFormat}
                onChange={(e) => {
                  setSelectedFormat(e.target.value);
                  pushFilters({ format: e.target.value, page: 1 });
                }}
                className="w-full px-3 py-2 border border-charcoal-200 text-sm bg-white"
              >
                <option value="">All Formats</option>
                {availableFormats.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between sm:justify-end gap-2">
            {(initialQ || initialCat || initialTag || initialFormat) && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1 text-xs font-medium text-burgundy-500 hover:underline px-2 py-2"
              >
                <X className="w-3.5 h-3.5" /> Clear Filters
              </button>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-charcoal-100 animate-pulse border border-charcoal-200" />
          ))}
        </div>
      ) : !results || results.items.length === 0 ? (
        <div className="bg-white border border-charcoal-200 p-12 text-center">
          <p className="font-serif text-xl text-charcoal-600 mb-2">No matching dispatches found</p>
          <p className="text-sm text-charcoal-400">
            Try different keywords or reset your category/topic filters.
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs font-medium text-charcoal-400 mb-6">
            Showing {results.items.length} of {results.total} result
            {results.total === 1 ? '' : 's'}
          </p>
          <ArticleGrid articles={results.items} columns={3} />

          {results.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-2">
              {Array.from({ length: results.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => pushFilters({ page: p })}
                  className={`px-3.5 py-1.5 text-sm border ${
                    p === page
                      ? 'bg-navy-500 text-white border-navy-500'
                      : 'bg-white text-charcoal-600 border-charcoal-200 hover:border-navy-400'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
