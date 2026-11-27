import { revalidatePath, revalidateTag } from 'next/cache';

export const CONTENT_CACHE_TAG = 'content';

/**
 * Invalidate Next.js data cache and route caches after any CMS write mutation.
 * Safe no-op if called outside Next.js server request context (e.g. CLI seeds).
 */
export function invalidateContentCache(paths: string[] = []): void {
  try {
    revalidateTag(CONTENT_CACHE_TAG);
    revalidatePath('/', 'layout');
    for (const p of paths) {
      revalidatePath(p);
    }
  } catch {
    // Ignore outside Next.js request lifecycle
  }
}
