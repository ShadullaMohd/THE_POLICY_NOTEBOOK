import type { ArticleStatus, UserRole } from '@/types';

const STATUS_CONFIG: Record<ArticleStatus, { label: string; className: string }> = {
  DRAFT: {
    label: 'Draft',
    className: 'bg-charcoal-100 text-charcoal-600 border-charcoal-200',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    className: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  APPROVED: {
    label: 'Approved',
    className: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  SCHEDULED: {
    label: 'Scheduled',
    className: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  PUBLISHED: {
    label: 'Published',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  ARCHIVED: {
    label: 'Archived',
    className: 'bg-zinc-100 text-zinc-500 border-zinc-200',
  },
};

export function StatusBadge({ status }: { status: ArticleStatus }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.DRAFT;
  return (
    <span
      className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${cfg.className}`}
    >
      {cfg.label}
    </span>
  );
}

const ROLE_STYLES: Record<UserRole, string> = {
  ADMIN: 'bg-burgundy-50 text-burgundy-600 border-burgundy-200',
  EDITOR: 'bg-navy-50 text-navy-600 border-navy-200',
  AUTHOR: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CONTRIBUTOR: 'bg-amber-50 text-amber-700 border-amber-200',
  READER: 'bg-charcoal-50 text-charcoal-500 border-charcoal-200',
};

export function RoleBadge({ role }: { role: UserRole }) {
  return (
    <span
      className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
        ROLE_STYLES[role] || ROLE_STYLES.READER
      }`}
    >
      {role}
    </span>
  );
}
