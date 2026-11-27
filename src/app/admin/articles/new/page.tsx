'use client';

import { Suspense } from 'react';
import { ArticleEditorClient } from '@/components/admin/ArticleEditorClient';

export default function NewArticlePage() {
  return (
    <Suspense
      fallback={<div className="py-16 text-center text-sm text-charcoal-400">Loading composer...</div>}
    >
      <ArticleEditorClient />
    </Suspense>
  );
}
