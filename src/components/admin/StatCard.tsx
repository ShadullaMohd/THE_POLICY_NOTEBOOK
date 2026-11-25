import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  accent?: 'navy' | 'burgundy' | 'emerald' | 'amber';
  sublabel?: string;
}

export function StatCard({
  label,
  value,
  icon,
  accent = 'navy',
  sublabel,
}: StatCardProps) {
  const accentStyles = {
    navy: 'border-t-navy-500 text-navy-500',
    burgundy: 'border-t-burgundy-500 text-burgundy-500',
    emerald: 'border-t-emerald-600 text-emerald-600',
    amber: 'border-t-amber-500 text-amber-600',
  }[accent];

  return (
    <div className={`bg-white border border-charcoal-200 border-t-4 ${accentStyles.split(' ')[0]} p-5`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-charcoal-400">
            {label}
          </p>
          <p className="font-serif text-3xl font-bold text-charcoal-700 mt-2">{value}</p>
          {sublabel && <p className="text-xs text-charcoal-400 mt-1">{sublabel}</p>}
        </div>
        <div className={`p-2 bg-cream-100 border border-charcoal-100 ${accentStyles.split(' ')[1]}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}
