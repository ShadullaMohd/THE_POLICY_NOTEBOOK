'use client';

import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        setShowBackTop(false);
        return;
      }
      const pct = Math.max(0, Math.min(100, (scrollTop / docHeight) * 100));
      setProgress(pct);
      setShowBackTop(scrollTop > 480);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 z-50 h-[3px] bg-transparent pointer-events-none"
      >
        <div
          className="h-full bg-burgundy-500 transition-[width] duration-100 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {showBackTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Scroll to top"
          className="fixed bottom-5 left-4 sm:bottom-6 sm:left-6 z-30 inline-flex items-center gap-1.5 px-3 py-2.5 bg-white/95 border border-charcoal-200 text-charcoal-700 hover:text-navy-500 hover:border-navy-500 shadow-md text-xs font-semibold rounded-sm backdrop-blur-sm transition-colors"
        >
          <ArrowUp className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Top</span>
        </button>
      )}
    </>
  );
}
