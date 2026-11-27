'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { LogIn, ArrowRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { PasswordInput } from '@/components/ui/PasswordInput';

function ReaderLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';
  const { login, features } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      toast.success(`Welcome back, ${user.displayName || user.author?.name || user.email}!`);
      if (user.role === 'ADMIN' && redirectTo === '/') {
        router.push('/');
      } else {
        router.push(redirectTo);
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  if (features.multiRoleWorkflow) {
    return (
      <div className="max-w-md mx-auto bg-white border border-charcoal-200 p-8 text-center">
        <h1 className="font-serif text-2xl font-bold text-charcoal-700 mb-2">
          Reader Accounts Disabled
        </h1>
        <p className="text-sm text-charcoal-500 mb-6">
          This deployment is currently running in 4-role newsroom mode (`MULTI_ROLE_WORKFLOW=true`).
        </p>
        <Link href="/admin/login" className="btn-primary inline-flex items-center gap-2">
          Editorial Team Sign In <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto bg-white border border-charcoal-200 p-8 shadow-sm">
      <div className="text-center mb-6">
        <div className="w-10 h-10 bg-navy-50 text-navy-500 border border-navy-100 flex items-center justify-center mx-auto mb-3">
          <LogIn className="w-5 h-5" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-charcoal-700">Reader Sign In</h1>
        <p className="text-xs text-charcoal-400 mt-1">
          Sign in to like articles and join policy discussions.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@domain.com"
            className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
          />
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
            Password
          </label>
          <PasswordInput
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full btn-primary py-3 sm:py-2.5 text-center"
        >
          {submitting ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-charcoal-100 text-center space-y-2 text-xs text-charcoal-500">
        <p>
          New to The Policy Notebook?{' '}
          <Link
            href={`/register${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
            className="text-navy-500 font-semibold hover:underline"
          >
            Create a free reader account
          </Link>
        </p>
        <p>
          Publisher / Admin?{' '}
          <Link href="/admin/login" className="text-burgundy-500 font-semibold hover:underline">
            Sign in to Editorial Studio
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function ReaderLoginPage() {
  return (
    <Layout>
      <section className="py-16 px-4">
        <Suspense
          fallback={
            <div className="max-w-md mx-auto bg-white border border-charcoal-200 p-8 text-center text-sm text-charcoal-400">
              Loading sign-in form...
            </div>
          }
        >
          <ReaderLoginForm />
        </Suspense>
      </section>
    </Layout>
  );
}
