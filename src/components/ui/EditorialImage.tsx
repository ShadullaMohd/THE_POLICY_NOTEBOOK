'use client';

import { useState } from 'react';
import { PolicyNotebookIcon } from '@/components/ui/BrandIcon';

interface EditorialImageProps {
  src?: string | null;
  alt: string;
  className?: string;
  aspect?: string;
  priority?: boolean;
}

export function EditorialImage({
  src,
  alt,
  className = '',
  aspect = '',
  priority = false,
}: EditorialImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`bg-navy-50 border border-charcoal-100 flex flex-col items-center justify-center text-navy-400 select-none ${aspect} ${className}`}
        aria-label={alt}
      >
        <PolicyNotebookIcon className="w-10 h-10 mb-2 opacity-80" />
        <span className="font-serif text-xs uppercase tracking-widest text-navy-500/70">
          The Policy Notebook
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      fetchPriority={priority ? 'high' : 'auto'}
      onError={() => setFailed(true)}
      className={`object-cover ${aspect} ${className}`}
    />
  );
}
