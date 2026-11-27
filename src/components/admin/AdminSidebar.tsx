'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  PenSquare,
  FlaskConical,
  Users,
  Tags,
  Mail,
  ExternalLink,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { PolicyNotebookIcon } from '@/components/ui/BrandIcon';
import { RoleBadge } from './StatusBadge';

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, features, logout } = useAuth();

  const isPrivileged = user?.role === 'ADMIN' || user?.role === 'EDITOR';

  const navItems = [
    { href: '/admin', label: 'Dashboard', icon: LayoutDashboard, visible: true },
    { href: '/admin/articles', label: 'Articles', icon: FileText, visible: true },
    { href: '/admin/articles/new', label: 'New Article', icon: PenSquare, visible: true },
    { href: '/admin/research', label: 'Research', icon: FlaskConical, visible: true },
    {
      href: '/admin/authors',
      label: 'Team & Authors',
      icon: Users,
      visible: features.multiRoleWorkflow && user?.role === 'ADMIN',
    },
    {
      href: '/admin/categories',
      label: 'Categories & Tags',
      icon: Tags,
      visible: isPrivileged,
    },
    {
      href: '/admin/subscribers',
      label: 'Subscribers',
      icon: Mail,
      visible: isPrivileged,
    },
  ].filter((item) => item.visible);

  const isActive = (href: string) => {
    if (href === '/admin') return pathname === '/admin';
    if (href === '/admin/articles') {
      return pathname === '/admin/articles' || pathname.startsWith('/admin/articles/edit');
    }
    return pathname.startsWith(href);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/admin/login');
  };

  return (
    <aside className="w-full lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:h-screen lg:overflow-y-auto bg-charcoal-800 text-white shrink-0 flex flex-col justify-between">
      <div>
        <div className="px-5 py-5 border-b border-charcoal-700 flex items-center gap-3">
          <PolicyNotebookIcon variant="light" className="w-7 h-7 shrink-0" />
          <div className="min-w-0">
            <Link href="/admin" className="font-serif font-bold text-base text-white block truncate">
              The Policy Notebook
            </Link>
            <span className="text-[10px] uppercase tracking-widest text-charcoal-300 block">
              Editorial Studio
            </span>
          </div>
        </div>

        <div className="px-4 py-3 border-b border-charcoal-700 bg-charcoal-900/50">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-charcoal-300">
            <Shield className="w-3 h-3 text-cream-200" />
            <span>
              {features.multiRoleWorkflow ? '4-Role Newsroom Mode' : '2-Role Solo Publisher Mode'}
            </span>
          </div>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 text-sm whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-navy-500 text-white font-medium'
                    : 'text-charcoal-200 hover:bg-charcoal-700 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-charcoal-700 space-y-3">
        {user && (
          <div className="text-xs space-y-1">
            <div className="font-medium text-white truncate">
              {user.author?.name || user.displayName || user.email}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-charcoal-300 truncate">{user.email}</span>
              <RoleBadge role={user.role} />
            </div>
          </div>
        )}

        <div className="flex items-center gap-2 pt-1">
          <Link
            href="/"
            target="_blank"
            className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs bg-charcoal-700 hover:bg-charcoal-600 text-cream-100 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Public Site
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs bg-charcoal-700 hover:bg-burgundy-500 text-cream-100 transition-colors"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>
    </aside>
  );
}
