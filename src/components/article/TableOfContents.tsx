'use client';

import { useState, useEffect } from 'react';
import { List, X } from 'lucide-react';
import type { TocHeading } from '@/lib/helpers';

export type { TocHeading };

export function TableOfContents({ headings }: { headings: TocHeading[] }) {
  const [activeId, setActiveId] = useState<string>(headings[0]?.id || '');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible.length > 0 && visible[0].target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: '-90px 0px -65% 0px',
        threshold: 0.1,
      }
    );

    headings.forEach((h) => {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length < 2) return null;

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      const y = el.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top: y, behavior: 'smooth' });
      setActiveId(id);
      setMobileOpen(false);
    }
  };

  return (
    <>
      <aside className="hidden lg:block w-56 flex-shrink-0">
        <div className="sticky top-28 border-l-2 border-charcoal-200 pl-4">
          <p className="text-[11px] font-sans font-bold uppercase tracking-widest text-charcoal-400 mb-3">
            In This Article
          </p>
          <nav aria-label="Table of contents" className="space-y-2">
            {headings.map((heading) => {
              const isActive = activeId === heading.id;
              return (
                <button
                  key={heading.id}
                  type="button"
                  onClick={() => scrollToHeading(heading.id)}
                  className={`block text-left text-xs leading-snug transition-colors w-full ${
                    heading.level === 3 ? 'pl-3' : ''
                  } ${
                    isActive
                      ? 'text-navy-500 font-semibold'
                      : 'text-charcoal-400 hover:text-charcoal-700'
                  }`}
                >
                  {heading.text}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      <div className="lg:hidden fixed bottom-5 right-4 z-30">
        {mobileOpen && (
          <>
            <div
              className="fixed inset-0 bg-charcoal-900/20 -z-10"
              onClick={() => setMobileOpen(false)}
              aria-hidden="true"
            />
            <div className="mb-3 w-72 max-w-[85vw] bg-white border border-charcoal-200 shadow-xl p-4 max-h-80 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-charcoal-100 pb-2 mb-3">
                <span className="text-xs font-bold uppercase tracking-widest text-navy-500">
                  In This Article
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="p-1.5 -mr-1 text-charcoal-400 hover:text-charcoal-700"
                  aria-label="Close contents"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <nav className="space-y-1">
                {headings.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => scrollToHeading(h.id)}
                    className={`block text-left text-sm w-full py-2 px-1 rounded-sm ${
                      h.level === 3 ? 'pl-4' : ''
                    } ${activeId === h.id ? 'text-navy-500 font-semibold bg-navy-50/60' : 'text-charcoal-600'}`}
                  >
                    {h.text}
                  </button>
                ))}
              </nav>
            </div>
          </>
        )}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-3 bg-navy-500 text-white text-xs font-semibold uppercase tracking-wider shadow-lg hover:bg-navy-600 rounded-sm"
          aria-label="Toggle table of contents"
        >
          <List className="w-4 h-4" />
          <span>Contents</span>
        </button>
      </div>
    </>
  );
}
