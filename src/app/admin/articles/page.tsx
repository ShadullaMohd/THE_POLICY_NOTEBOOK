'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { PenSquare, Search, Eye, Edit3, Trash2, Globe } from 'lucide-react';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { apiDelete, apiGet, apiPut, peekApiCache, ApiError } from '@/lib/api';
import { formatIndianDate } from '@/lib/helpers';
import type { ArticleSummary, PaginatedResponse } from '@/types';

export default function AdminArticlesPage() {
  const { user, features, refreshNavCategories } = useAuth();
  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'EDITOR';

  const [statusFilter, setStatusFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const initialUrl = '/api/articles?includeAll=true&page=1&pageSize=15';
  const [articles, setArticles] = useState<PaginatedResponse<ArticleSummary> | null>(() =>
    peekApiCache<PaginatedResponse<ArticleSummary>>(initialUrl)
  );
  const [loading, setLoading] = useState(
    () => !peekApiCache<PaginatedResponse<ArticleSummary>>(initialUrl)
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 220);
    return () => clearTimeout(timer);
  }, [search]);

  const statuses = features.multiRoleWorkflow
    ? ['ALL', 'PUBLISHED', 'UNDER_REVIEW', 'APPROVED', 'SCHEDULED', 'DRAFT', 'ARCHIVED']
    : ['ALL', 'PUBLISHED', 'SCHEDULED', 'DRAFT', 'ARCHIVED'];

  const loadArticles = useCallback(async () => {
    const qs = new URLSearchParams();
    qs.set('includeAll', 'true');
    qs.set('page', String(page));
    qs.set('pageSize', '15');
    if (statusFilter !== 'ALL') qs.set('status', statusFilter);
    if (debouncedSearch) qs.set('search', debouncedSearch);

    const url = `/api/articles?${qs.toString()}`;
    const cached = peekApiCache<PaginatedResponse<ArticleSummary>>(url);
    if (cached) {
      setArticles(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const res = await apiGet<PaginatedResponse<ArticleSummary>>(url);
      setArticles(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load articles.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, debouncedSearch]);

  useEffect(() => {
    loadArticles();
  }, [loadArticles]);

  const handleQuickPublish = async (id: string) => {
    try {
      await apiPut(`/api/articles/${id}/status`, { status: 'PUBLISHED' });
      toast.success('Article published live.');
      loadArticles();
      refreshNavCategories();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to publish.');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiDelete(`/api/articles/${id}`);
      toast.success('Article deleted.');
      setConfirmDeleteId(null);
      loadArticles();
      refreshNavCategories();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to delete article.');
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-charcoal-700">Articles</h1>
            <p className="text-xs text-charcoal-400 mt-1">
              Manage published dispatches, drafts, and scheduled releases.
            </p>
          </div>
          <Link href="/admin/articles/new" className="btn-primary inline-flex items-center gap-2">
            <PenSquare className="w-4 h-4" /> New Article
          </Link>
        </div>

        <div className="bg-white border border-charcoal-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-wrap gap-1.5">
            {statuses.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setStatusFilter(s);
                  setPage(1);
                }}
                className={`px-3 py-1.5 text-xs font-semibold border transition-colors ${
                  statusFilter === s
                    ? 'bg-navy-500 text-white border-navy-500'
                    : 'bg-cream-50 text-charcoal-600 border-charcoal-200 hover:border-navy-400'
                }`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-charcoal-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search headlines..."
              className="w-full pl-9 pr-3 py-2 border border-charcoal-200 text-xs"
            />
          </div>
        </div>

        <div className="bg-white border border-charcoal-200 overflow-x-auto">
          {loading ? (
            <div className="p-12 text-center text-sm text-charcoal-400">Loading articles...</div>
          ) : !articles || articles.items.length === 0 ? (
            <div className="p-12 text-center text-sm text-charcoal-400">
              No articles match the selected filter.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-50 border-b border-charcoal-200 text-[11px] font-bold uppercase tracking-wider text-charcoal-400">
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100 text-sm">
                {articles.items.map((item) => (
                  <tr key={item.id} className="hover:bg-cream-50/70">
                    <td className="py-3.5 px-4 max-w-md">
                      <Link
                        href={`/admin/articles/edit/${item.id}`}
                        className="font-serif font-semibold text-charcoal-700 hover:text-navy-500 block"
                      >
                        {item.title}
                      </Link>
                      <span className="text-xs text-charcoal-400">
                        {item.author.name} • {item.format} • {item.viewCount} views
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-charcoal-500">{item.category.name}</td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3.5 px-4 text-xs text-charcoal-400 whitespace-nowrap">
                      {formatIndianDate(item.publishedAt || item.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {isPrivileged && item.status !== 'PUBLISHED' && (
                          <button
                            type="button"
                            onClick={() => handleQuickPublish(item.id)}
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 border border-emerald-200 text-xs inline-flex items-center gap-1"
                            title="Publish immediately"
                          >
                            <Globe className="w-3.5 h-3.5" /> Publish
                          </button>
                        )}
                        <Link
                          href={`/article/${item.slug}`}
                          target="_blank"
                          className="p-1.5 text-charcoal-500 hover:text-navy-500"
                          title="Preview"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/admin/articles/edit/${item.id}`}
                          className="p-1.5 text-navy-500 hover:bg-navy-50"
                          title="Edit"
                        >
                          <Edit3 className="w-4 h-4" />
                        </Link>
                        {user?.role === 'ADMIN' &&
                          (confirmDeleteId === item.id ? (
                            <span className="inline-flex items-center gap-1 text-xs">
                              <button
                                type="button"
                                onClick={() => handleDelete(item.id)}
                                className="px-2 py-1 bg-burgundy-500 text-white"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 border border-charcoal-200"
                              >
                                Cancel
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(item.id)}
                              className="p-1.5 text-burgundy-500 hover:bg-burgundy-50"
                              title="Delete"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {articles && articles.totalPages > 1 && (
          <div className="flex justify-center gap-2">
            {Array.from({ length: articles.totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`px-3 py-1.5 text-xs border ${
                  p === page
                    ? 'bg-navy-500 text-white border-navy-500'
                    : 'bg-white text-charcoal-600 border-charcoal-200'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        )}
    </div>
  );
}
