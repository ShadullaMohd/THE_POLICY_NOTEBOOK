'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { AdminSidebar } from './AdminSidebar';

export function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, features } = useAuth();

  const isCmsAllowed = Boolean(
    user &&
      user.role !== 'READER' &&
      (features.multiRoleWorkflow ? true : user.role === 'ADMIN')
  );

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/admin/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen bg-cream-50 flex items-center justify-center">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-navy-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-charcoal-400">Verifying editorial session...</p>
        </div>
      </div>
    );
  }

  if (!isCmsAllowed) {
    return (
      <div className="min-h-screen bg-cream-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-charcoal-200 p-8 text-center">
          <Lock className="w-10 h-10 text-burgundy-500 mx-auto mb-3" />
          <h1 className="font-serif text-2xl font-bold text-charcoal-700 mb-2">
            Editorial Access Restricted
          </h1>
          <p className="text-sm text-charcoal-500 mb-6">
            Your signed-in account ({user?.email}, role: {user?.role}) does not have access to the
            Editorial Studio under the current workflow mode.
          </p>
          <div className="flex items-center justify-center gap-3">
            <Link href="/" className="btn-primary">
              Go to Public Site
            </Link>
            <Link href="/admin/login" className="btn-outline">
              Switch Account
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-50 flex flex-col lg:block">
      <AdminSidebar />
      <main className="flex-1 min-w-0 p-5 sm:p-8 lg:ml-64">{children}</main>
    </div>
  );
}
