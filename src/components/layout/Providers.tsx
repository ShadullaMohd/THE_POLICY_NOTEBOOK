'use client';

import React from 'react';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from '@/context/AuthContext';
import type { AppFeatures } from '@/types';

export function Providers({
  children,
  initialFeatures,
}: {
  children: React.ReactNode;
  initialFeatures?: AppFeatures;
}) {
  return (
    <AuthProvider initialFeatures={initialFeatures}>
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
