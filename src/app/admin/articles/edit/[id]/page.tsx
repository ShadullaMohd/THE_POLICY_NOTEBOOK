'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { ArticleEditorClient } from '@/components/admin/ArticleEditorClient';

export default function EditArticlePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  return (
    <Suspense
      fallback={<div className="py-16 text-center text-sm text-charcoal-400">Loading editor...</div>}
    >
      <ArticleEditorClient articleId={id} />
    </Suspense>
  );
}
