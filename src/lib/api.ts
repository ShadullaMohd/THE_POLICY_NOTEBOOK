import type { ApiResponse } from '@/types';

const TOKEN_KEY = 'policynotebook_access_token';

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

export function apiGet<T>(url: string): Promise<T> {
  return request<T>(url, { method: 'GET' });
}

export function apiPost<T>(url: string, data?: unknown): Promise<T> {
  return request<T>(url, {
    method: 'POST',
    body: data instanceof FormData ? data : data !== undefined ? JSON.stringify(data) : undefined,
  });
}

export function apiPut<T>(url: string, data?: unknown): Promise<T> {
  return request<T>(url, {
    method: 'PUT',
    body: data instanceof FormData ? data : data !== undefined ? JSON.stringify(data) : undefined,
  });
}

export function apiDelete<T = null>(url: string): Promise<T> {
  return request<T>(url, { method: 'DELETE' });
}

export async function apiUploadImage(
  file: File,
  altText?: string
): Promise<{ url: string; id: string }> {
  const formData = new FormData();
  formData.append('file', file);
  if (altText) formData.append('altText', altText);
  return request<{ url: string; id: string }>('/api/upload', {
    method: 'POST',
    body: formData,
  });
}
