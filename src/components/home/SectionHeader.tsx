import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  viewAllTo?: string;
  viewAllLabel?: string;
  accent?: 'navy' | 'burgundy';
}

export function SectionHeader({
  title,
  subtitle,
  viewAllTo,
  viewAllLabel = 'View All',
  accent = 'navy',
}: SectionHeaderProps) {
  const barColor = accent === 'burgundy' ? 'bg-burgundy-500' : 'bg-navy-500';

  return (
    <div className="mb-8 border-b border-charcoal-200 pb-3 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
      <div>
        <div className={`w-12 h-0.5 ${barColor} mb-3`} />
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-charcoal-700 tracking-tight">
          {title}
        </h2>
        {subtitle && <p className="text-sm text-charcoal-400 mt-1">{subtitle}</p>}
      </div>
      {viewAllTo && (
        <Link
          href={viewAllTo}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-navy-500 hover:text-burgundy-500 transition-colors shrink-0"
        >
          {viewAllLabel} <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}
