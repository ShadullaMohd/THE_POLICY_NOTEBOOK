'use client';

import React, { Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import { NavigationProgress } from '@/components/ui/NavigationProgress';
import type { AppFeatures, ArticleFormat, Category } from '@/types';

export function Providers({
  children,
  initialFeatures,
  initialNavCategories,
  initialPublishedFormats,
}: {
  children: React.ReactNode;
  initialFeatures?: AppFeatures;
  initialNavCategories?: Category[];
  initialPublishedFormats?: ArticleFormat[];
}) {
  return (
    <AuthProvider
      initialFeatures={initialFeatures}
      initialNavCategories={initialNavCategories}
      initialPublishedFormats={initialPublishedFormats}
    >
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: '#1b1b1b',
            color: '#fefdfb',
            borderRadius: '2px',
            fontSize: '13px',
          },
        }}
      />
    </AuthProvider>
  );
}
