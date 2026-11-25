'use client';

import { useState, useEffect, useCallback } from 'react';
import { apiGet } from '@/lib/api';
import type { ArticleSummary, Category, PaginatedResponse, Tag } from '@/types';

export interface ArticleQueryParams {
  category?: string;
  tag?: string;
  author?: string;
  format?: string;
  search?: string;
  featured?: boolean;
  trending?: boolean;
  status?: string;
  sort?: 'latest' | 'trending' | 'oldest';
  includeAll?: boolean;
  page?: number;
  pageSize?: number;
}

export function buildArticleQuery(params: ArticleQueryParams): string {
  const qs = new URLSearchParams();
  if (params.category) qs.set('category', params.category);
  if (params.tag) qs.set('tag', params.tag);
  if (params.author) qs.set('author', params.author);
  if (params.format) qs.set('format', params.format);
  if (params.search) qs.set('search', params.search);
  if (params.featured) qs.set('featured', 'true');
  if (params.trending) qs.set('trending', 'true');
  if (params.status) qs.set('status', params.status);
  if (params.sort) qs.set('sort', params.sort);
  if (params.includeAll) qs.set('includeAll', 'true');
  if (params.page) qs.set('page', String(params.page));
  if (params.pageSize) qs.set('pageSize', String(params.pageSize));
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export function useArticles(params: ArticleQueryParams, deps: unknown[] = []) {
  const [data, setData] = useState<PaginatedResponse<ArticleSummary> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const query = buildArticleQuery(params);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiGet<PaginatedResponse<ArticleSummary>>(`/api/articles${query}`);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load articles');
    } finally {
      setIsLoading(false);
    }
  }, [query]);

  useEffect(() => {
    refetch();
  }, [refetch, ...deps]);

  return { data, isLoading, error, refetch };
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGet<Category[]>('/api/categories');
      setCategories(res);
    } catch {
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { categories, isLoading, refetch };
}

export function useTags() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refetch = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await apiGet<Tag[]>('/api/tags');
      setTags(res);
    } catch {
      setTags([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { tags, isLoading, refetch };
}

export function formatIndianDate(dateStr?: string | Date | null): string {
  if (!dateStr) return '';
  try {
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}
