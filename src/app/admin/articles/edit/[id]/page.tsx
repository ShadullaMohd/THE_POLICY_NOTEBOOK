'use client';

import { useParams } from 'next/navigation';
import { ArticleEditorClient } from '@/components/admin/ArticleEditorClient';

export default function EditArticlePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;

  return <ArticleEditorClient articleId={id} />;
}
