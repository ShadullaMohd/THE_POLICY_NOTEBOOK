'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FileText,
  Globe,
  FileEdit,
  Clock,
  Mail,
  Users,
  PenSquare,
  ExternalLink,
} from 'lucide-react';
import { StatCard } from '@/components/admin/StatCard';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { useAuth } from '@/context/AuthContext';
import { apiGet, peekApiCache } from '@/lib/api';
import { formatIndianDate } from '@/lib/helpers';
import type { ArticleStatus, DashboardStats } from '@/types';

interface RecentArticle {
  id: string;
  title: string;
  slug: string;
  format: string;
  status: ArticleStatus;
  viewCount: number;
  updatedAt: string;
  author: { id: string; name: string; slug: string };
  category: { id: string; name: string; slug: string };
}

export default function AdminDashboardPage() {
  const { user, features } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(() =>
    peekApiCache<DashboardStats>('/api/dashboard/stats')
  );
  const [recent, setRecent] = useState<RecentArticle[]>(
    () => peekApiCache<RecentArticle[]>('/api/dashboard/recent') || []
  );
  const [loading, setLoading] = useState(
    () =>
      !peekApiCache<DashboardStats>('/api/dashboard/stats') ||
      !peekApiCache<RecentArticle[]>('/api/dashboard/recent')
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<DashboardStats>('/api/dashboard/stats'),
      apiGet<RecentArticle[]>('/api/dashboard/recent'),
    ])
      .then(([s, r]) => {
        if (!active) return;
        setStats(s);
        setRecent(r);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-charcoal-200 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-burgundy-500">
              Editorial Overview
            </p>
            <h1 className="font-serif text-3xl font-bold text-charcoal-700 mt-1">
              Welcome, {user?.author?.name || user?.displayName || 'Publisher'}
            </h1>
            <p className="text-xs text-charcoal-400 mt-1">
              Active workflow:{' '}
              <strong>
                {features.multiRoleWorkflow
                  ? '4-Role Newsroom Mode (MULTI_ROLE_WORKFLOW=true)'
                  : '2-Role Solo Publisher Mode (MULTI_ROLE_WORKFLOW=false)'}
              </strong>
            </p>
          </div>
          <Link
            href="/admin/articles/new"
            className="btn-primary inline-flex items-center gap-2 shrink-0"
          >
            <PenSquare className="w-4 h-4" /> Write New Dispatch
          </Link>
        </div>

        {loading || !stats ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-28 bg-white border border-charcoal-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Dispatches"
              value={stats.totalArticles}
              icon={<FileText className="w-5 h-5" />}
              accent="navy"
            />
            <StatCard
              label="Published Live"
              value={stats.publishedArticles}
              icon={<Globe className="w-5 h-5" />}
              accent="emerald"
            />
            <StatCard
              label="In Drafts"
              value={stats.draftArticles}
              icon={<FileEdit className="w-5 h-5" />}
              accent="amber"
            />
            {features.multiRoleWorkflow ? (
              <StatCard
                label="Pending Review"
                value={stats.reviewArticles}
                icon={<Clock className="w-5 h-5" />}
                accent="burgundy"
              />
            ) : (
              <StatCard
                label="Briefing Subscribers"
                value={stats.totalSubscribers}
                icon={<Mail className="w-5 h-5" />}
                accent="burgundy"
              />
            )}
          </div>
        )}

        {stats && features.multiRoleWorkflow && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <StatCard
              label="Active Writers & Editors"
              value={stats.totalAuthors}
              icon={<Users className="w-5 h-5" />}
              accent="navy"
            />
            <StatCard
              label="Active Newsletter Subscribers"
              value={stats.totalSubscribers}
              icon={<Mail className="w-5 h-5" />}
              accent="burgundy"
            />
          </div>
        )}

        <div className="bg-white border border-charcoal-200">
          <div className="px-6 py-4 border-b border-charcoal-200 flex items-center justify-between">
            <h2 className="font-serif text-xl font-bold text-charcoal-700">Recent Dispatches</h2>
            <Link href="/admin/articles" className="text-xs font-semibold text-navy-500 hover:underline">
              View All Articles →
            </Link>
          </div>

          {recent.length === 0 ? (
            <div className="p-8 text-center text-sm text-charcoal-400">
              No articles yet. Create your first dispatch!
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-cream-50 border-b border-charcoal-200 text-[11px] font-bold uppercase tracking-wider text-charcoal-400">
                    <th className="py-3 px-4">Headline</th>
                    <th className="py-3 px-4">Section</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Views</th>
                    <th className="py-3 px-4">Updated</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal-100 text-sm">
                  {recent.map((item) => (
                    <tr key={item.id} className="hover:bg-cream-50/70">
                      <td className="py-3.5 px-4 font-serif font-semibold text-charcoal-700 max-w-md">
                        <Link href={`/admin/articles/edit/${item.id}`} className="hover:text-navy-500">
                          {item.title}
                        </Link>
                        <p className="text-[11px] font-sans font-normal text-charcoal-400 mt-0.5">
                          By {item.author.name} • {item.format}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-charcoal-500">
                        {item.category.name}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-charcoal-500">{item.viewCount}</td>
                      <td className="py-3.5 px-4 text-xs text-charcoal-400 whitespace-nowrap">
                        {formatIndianDate(item.updatedAt)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-2">
                        <Link
                          href={`/admin/articles/edit/${item.id}`}
                          className="text-xs font-medium text-navy-500 hover:underline"
                        >
                          Edit
                        </Link>
                        <Link
                          href={`/article/${item.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-0.5 text-xs text-charcoal-400 hover:text-navy-500"
                          title="Preview"
                        >
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>
    </div>
  );
}
