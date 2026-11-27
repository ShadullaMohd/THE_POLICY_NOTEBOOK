'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowRight } from 'lucide-react';
import { apiGet } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { formatIndianDate } from '@/hooks/useArticles';
import type { ArticleSummary, PaginatedResponse } from '@/types';

export function SearchOverlay({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const { navCategories: categories, publishedFormats } = useAuth();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedFormat, setSelectedFormat] = useState('');
  const [results, setResults] = useState<ArticleSummary[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('policynotebook_recent_searches');
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    if (!query.trim() && !selectedCategory && !selectedFormat) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const params = new URLSearchParams();
        if (query.trim()) params.set('search', query.trim());
        if (selectedCategory) params.set('category', selectedCategory);
        if (selectedFormat) params.set('format', selectedFormat);
        params.set('pageSize', '6');

        const res = await apiGet<PaginatedResponse<ArticleSummary>>(
          `/api/articles?${params.toString()}`
        );
        setResults(res.items);
      } catch {
        setResults([]);
      } finally {
        setIsSearching(false);
      }
    }, 260);

    return () => clearTimeout(timer);
  }, [query, selectedCategory, selectedFormat, isOpen]);

  if (!isOpen) return null;

  const saveRecentSearch = (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    const next = [clean, ...recentSearches.filter((item) => item !== clean)].slice(0, 5);
    setRecentSearches(next);
    try {
      localStorage.setItem('policynotebook_recent_searches', JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveRecentSearch(query);
    const params = new URLSearchParams();
    if (query.trim()) params.set('q', query.trim());
    if (selectedCategory) params.set('category', selectedCategory);
    if (selectedFormat) params.set('format', selectedFormat);
    onClose();
    router.push(`/search?${params.toString()}`);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-charcoal-900/75 backdrop-blur-sm flex items-start justify-center pt-4 sm:pt-20 px-3 sm:px-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Search The Policy Notebook"
    >
      <div className="w-full max-w-3xl bg-cream-50 border border-charcoal-200 shadow-xl p-4 sm:p-8 mb-8 sm:mb-12">
        <div className="flex items-center justify-between border-b border-charcoal-200 pb-3 sm:pb-4 mb-4 sm:mb-6">
          <span className="font-serif text-base sm:text-lg font-semibold text-navy-500">
            Search Archive &amp; Research
          </span>
          <button
            type="button"
            onClick={onClose}
            className="p-2 -mr-1 text-charcoal-400 hover:text-charcoal-700 transition-colors"
            aria-label="Close search"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div className="relative">
            <Search className="w-5 h-5 text-charcoal-400 absolute left-3.5 sm:left-4 top-1/2 -translate-y-1/2" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search headlines, topics, authors..."
              className="w-full pl-11 sm:pl-12 pr-24 sm:pr-28 py-3 sm:py-3.5 bg-white border border-charcoal-200 text-charcoal-700 font-sans text-base focus:outline-none focus:border-navy-500"
            />
            <button
              type="submit"
              className="absolute right-1.5 sm:right-2 top-1/2 -translate-y-1/2 px-3.5 sm:px-4 py-1.5 bg-navy-500 text-white text-xs sm:text-sm font-medium hover:bg-navy-600 transition-colors"
            >
              Search
            </button>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5 sm:gap-3 pt-1">
            {categories.length > 0 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 sm:py-1.5 bg-white border border-charcoal-200 text-sm sm:text-xs font-medium text-charcoal-600 focus:outline-none focus:border-navy-500"
                aria-label="Filter by category"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}

            {publishedFormats.length > 0 && (
              <select
                value={selectedFormat}
                onChange={(e) => setSelectedFormat(e.target.value)}
                className="w-full sm:w-auto px-3 py-2 sm:py-1.5 bg-white border border-charcoal-200 text-sm sm:text-xs font-medium text-charcoal-600 focus:outline-none focus:border-navy-500"
                aria-label="Filter by format"
              >
                <option value="">All Formats</option>
                {publishedFormats.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            )}
          </div>
        </form>

        {!query.trim() && !selectedCategory && !selectedFormat && recentSearches.length > 0 && (
          <div className="mt-6 pt-4 border-t border-charcoal-100">
            <p className="text-xs font-semibold uppercase tracking-wider text-charcoal-400 mb-3">
              Recent Searches
            </p>
            <div className="flex flex-wrap gap-2">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => setQuery(term)}
                  className="px-3 py-1 bg-white border border-charcoal-200 text-xs text-charcoal-600 hover:border-navy-500 hover:text-navy-500"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {(isSearching || results.length > 0 || query.trim()) && (
          <div className="mt-6 pt-4 border-t border-charcoal-200">
            {isSearching ? (
              <p className="text-sm text-charcoal-400 py-4">Searching publications...</p>
            ) : results.length === 0 ? (
              <p className="text-sm text-charcoal-400 py-4">
                No matching articles found for your query.
              </p>
            ) : (
              <div className="divide-y divide-charcoal-100">
                {results.map((article) => (
                  <Link
                    key={article.id}
                    href={`/article/${article.slug}`}
                    onClick={() => {
                      saveRecentSearch(query);
                      onClose();
                    }}
                    className="block py-3.5 group"
                  >
                    <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-burgundy-500 mb-1">
                      <span>{article.category.name}</span>
                      <span className="text-charcoal-300">•</span>
                      <span className="text-navy-500">{article.format}</span>
                    </div>
                    <h4 className="font-serif text-base font-semibold text-charcoal-700 group-hover:text-navy-500 transition-colors">
                      {article.title}
                    </h4>
                    <p className="text-xs text-charcoal-400 mt-1">
                      By {article.author.name}
                      {article.publishedAt ? ` — ${formatIndianDate(article.publishedAt)}` : ''}
                    </p>
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-navy-500 hover:text-burgundy-500 pt-2"
                >
                  View all search results <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
