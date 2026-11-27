import type { ApiResponse } from '@/types';

const TOKEN_KEY = 'policynotebook_access_token';
const DEFAULT_GET_CACHE_TTL_MS = 25_000;

interface CacheEntry {
  data: unknown;
  timestamp: number;
}

const getCache = new Map<string, CacheEntry>();
const inflightGets = new Map<string, Promise<unknown>>();

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  invalidateClientCache();
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

function isCacheableGet(url: string): boolean {
  return !url.includes('/api/auth/');
}

export function peekApiCache<T>(
  url: string,
  maxAgeMs = DEFAULT_GET_CACHE_TTL_MS
): T | null {
  if (typeof window === 'undefined' || !isCacheableGet(url)) return null;
  const hit = getCache.get(url);
  if (!hit) return null;
  if (Date.now() - hit.timestamp > maxAgeMs) {
    getCache.delete(url);
    return null;
  }
  return hit.data as T;
}

export function invalidateClientCache(urlPrefix?: string): void {
  if (!urlPrefix) {
    getCache.clear();
    return;
  }
  for (const key of getCache.keys()) {
    if (key.startsWith(urlPrefix)) {
      getCache.delete(key);
    }
  }
}

export class ApiError extends Error {
  status: number;
  errors?: Array<{ path: string; message: string }>;

  constructor(
    message: string,
    status: number,
    errors?: Array<{ path: string; message: string }>
  ) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});

  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (
    typeof window !== 'undefined' &&
    response.status === 401 &&
    !url.includes('/api/auth/') &&
    window.location.pathname.startsWith('/admin') &&
    window.location.pathname !== '/admin/login'
  ) {
    setStoredToken(null);
    window.location.href = '/admin/login';
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (!response.ok) {
      throw new ApiError(`Request failed with status ${response.status}`, response.status);
    }
    return undefined as T;
  }

  const json = (await response.json()) as ApiResponse<T> & {
    errors?: Array<{ path: string; message: string }>;
  };

  if (!response.ok || json.success === false) {
    throw new ApiError(
      json.message || `Request failed (${response.status})`,
      response.status,
      json.errors
    );
  }

  return json.data;
}

export function apiGet<T>(
  url: string,
  options?: { fresh?: boolean; cacheTtlMs?: number }
): Promise<T> {
  const ttl = options?.cacheTtlMs ?? DEFAULT_GET_CACHE_TTL_MS;
  const cacheable = typeof window !== 'undefined' && !options?.fresh && isCacheableGet(url);

  if (cacheable) {
    const cached = peekApiCache<T>(url, ttl);
    if (cached !== null) {
      return Promise.resolve(cached);
    }
    const existing = inflightGets.get(url);
    if (existing) {
      return existing as Promise<T>;
    }
  }

  const promise = request<T>(url, { method: 'GET' })
    .then((data) => {
      if (cacheable) {
        getCache.set(url, { data, timestamp: Date.now() });
      }
      return data;
    })
    .finally(() => {
      inflightGets.delete(url);
    });

  if (cacheable) {
    inflightGets.set(url, promise);
  }
  return promise;
}

export async function apiPost<T>(url: string, data?: unknown): Promise<T> {
  const res = await request<T>(url, {
    method: 'POST',
    body: data instanceof FormData ? data : data !== undefined ? JSON.stringify(data) : undefined,
  });
  invalidateClientCache();
  return res;
}

export async function apiPut<T>(url: string, data?: unknown): Promise<T> {
  const res = await request<T>(url, {
    method: 'PUT',
    body: data instanceof FormData ? data : data !== undefined ? JSON.stringify(data) : undefined,
  });
  invalidateClientCache();
  return res;
}

export async function apiDelete<T = null>(url: string): Promise<T> {
  const res = await request<T>(url, { method: 'DELETE' });
  invalidateClientCache();
  return res;
}

export async function apiUploadImage(
  file: File,
  altText?: string
): Promise<{ url: string; id: string }> {
  const formData = new FormData();
  formData.append('image', file);
  if (altText) formData.append('altText', altText);
  return request<{ url: string; id: string }>('/api/upload', {
    method: 'POST',
    body: formData,
  });
}
