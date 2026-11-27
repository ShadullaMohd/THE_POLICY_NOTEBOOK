'use client';

import { useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { Download, Trash2 } from 'lucide-react';
import { apiDelete, apiGet, peekApiCache, ApiError } from '@/lib/api';
import { formatIndianDate } from '@/lib/helpers';
import type { SubscriberListResponse } from '@/types';

export default function AdminSubscribersPage() {
  const initialUrl = '/api/newsletter/subscribers?status=all&page=1&pageSize=25';
  const [data, setData] = useState<SubscriberListResponse | null>(() =>
    peekApiCache<SubscriberListResponse>(initialUrl)
  );
  const [loading, setLoading] = useState(() => !peekApiCache<SubscriberListResponse>(initialUrl));
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'unsubscribed'>('all');
  const [page, setPage] = useState(1);

  const loadSubscribers = useCallback(async () => {
    const url = `/api/newsletter/subscribers?status=${statusFilter}&page=${page}&pageSize=25`;
    const cached = peekApiCache<SubscriberListResponse>(url);
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setLoading(true);
    }
    try {
      const res = await apiGet<SubscriberListResponse>(url);
      setData(res);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to load subscribers.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  useEffect(() => {
    loadSubscribers();
  }, [loadSubscribers]);

  const handleRemove = async (id: string) => {
    try {
      await apiDelete(`/api/newsletter/subscribers/${id}`);
      toast.success('Subscriber removed.');
      loadSubscribers();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Failed to remove subscriber.');
    }
  };

  const handleExportCsv = () => {
    if (!data || data.items.length === 0) return;
    const rows = [
      ['Email', 'Status', 'Subscribed At'].join(','),
      ...data.items.map((s) =>
        [
          `"${s.email.replace(/"/g, '""')}"`,
          s.isActive ? 'active' : 'unsubscribed',
          s.subscribedAt,
        ].join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'policy-notebook-subscribers.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-4">
          <div>
            <h1 className="font-serif text-3xl font-bold text-charcoal-700">
              Newsletter Subscribers
            </h1>
            <p className="text-xs text-charcoal-400 mt-1">
              {data ? `${data.activeCount} active subscriber(s)` : 'Manage weekly briefing readers'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!data || data.items.length === 0}
            className="btn-outline text-xs inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" /> Export Page CSV
          </button>
        </div>

        <div className="flex gap-2">
          {(['all', 'active', 'unsubscribed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => {
                setStatusFilter(st);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-semibold uppercase border ${
                statusFilter === st
                  ? 'bg-navy-500 text-white border-navy-500'
                  : 'bg-white text-charcoal-600 border-charcoal-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <div className="bg-white border border-charcoal-200 overflow-x-auto">
          {loading ? (
            <div className="p-8 text-center text-sm text-charcoal-400">Loading subscribers...</div>
          ) : !data || data.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-charcoal-400">
              No subscribers found in this view.
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream-50 border-b border-charcoal-200 text-[11px] font-bold uppercase tracking-wider text-charcoal-400">
                  <th className="py-3 px-4">Email Address</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Subscribed On</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal-100 text-sm">
                {data.items.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-3 px-4 font-medium text-charcoal-700">{sub.email}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold uppercase border ${
                          sub.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-zinc-100 text-zinc-500 border-zinc-200'
                        }`}
                      >
                        {sub.isActive ? 'Active' : 'Unsubscribed'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-charcoal-400">
                      {formatIndianDate(sub.subscribedAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleRemove(sub.id)}
                        className="p-1.5 text-burgundy-500 hover:bg-burgundy-50"
                        title="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
  );
}
