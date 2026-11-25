import type { ArticleFormat } from '@/types';

const FORMAT_STYLES: Record<ArticleFormat, { label: string; className: string }> = {
  NEWS: { label: 'News', className: 'bg-navy-500 text-white' },
  ANALYSIS: { label: 'Analysis', className: 'bg-teal-800 text-white' },
  EXPLAINER: { label: 'Explainer', className: 'bg-amber-700 text-white' },
  RESEARCH: { label: 'Research', className: 'bg-emerald-900 text-white' },
  OPINION: { label: 'Opinion', className: 'bg-burgundy-500 text-white' },
};

export function FormatBadge({
  format,
  variant = 'solid',
  className = '',
}: {
  format: ArticleFormat;
  variant?: 'solid' | 'subtle';
  className?: string;
}) {
  const cfg = FORMAT_STYLES[format] || FORMAT_STYLES.NEWS;

  if (variant === 'subtle') {
    const subtleColors: Record<ArticleFormat, string> = {
      NEWS: 'text-navy-600 border-navy-200 bg-navy-50',
      ANALYSIS: 'text-teal-800 border-teal-200 bg-teal-50',
      EXPLAINER: 'text-amber-800 border-amber-200 bg-amber-50',
      RESEARCH: 'text-emerald-900 border-emerald-200 bg-emerald-50',
      OPINION: 'text-burgundy-600 border-burgundy-200 bg-burgundy-50',
    };
    return (
      <span
        className={`inline-block px-2 py-0.5 text-[10px] font-sans font-semibold uppercase tracking-widest border ${subtleColors[format]} ${className}`}
      >
        {cfg.label}
      </span>
    );
  }

  return (
    <span
      className={`inline-block px-2.5 py-0.5 text-[10px] font-sans font-semibold uppercase tracking-widest ${cfg.className} ${className}`}
    >
      {cfg.label}
    </span>
  );
}
