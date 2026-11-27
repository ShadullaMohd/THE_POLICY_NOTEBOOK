'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import toast from 'react-hot-toast';
import { UserPlus, ArrowRight } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';
import { PasswordInput } from '@/components/ui/PasswordInput';

function ReaderRegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';
  const { registerReader, features } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await registerReader({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      toast.success('Welcome to The Policy Notebook!');
      router.push(redirectTo);
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  if (features.multiRoleWorkflow) {
    return (
      <div className="max-w-md mx-auto bg-white border border-charcoal-200 p-8 text-center">
        <h1 className="font-serif text-2xl font-bold text-charcoal-700 mb-2">
          Reader Registration Disabled
        </h1>
        <p className="text-sm text-charcoal-500 mb-6">
          Public reader sign-up is turned off in 4-role newsroom mode.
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
        <div className="w-10 h-10 bg-burgundy-50 text-burgundy-500 border border-burgundy-100 flex items-center justify-center mx-auto mb-3">
          <UserPlus className="w-5 h-5" />
        </div>
        <h1 className="font-serif text-2xl font-bold text-charcoal-700">Create Reader Account</h1>
        <p className="text-xs text-charcoal-400 mt-1">
          Free registration lets you like dispatches and join policy discussions.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
            Display Name
          </label>
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your full name"
            className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
          />
        </div>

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
            Password (min 8 characters)
          </label>
          <PasswordInput
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a strong password"
            className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full btn-primary py-3 sm:py-2.5 text-center"
        >
          {submitting ? 'Creating Account...' : 'Create Free Account'}
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-charcoal-100 text-center text-xs text-charcoal-500">
        Already have an account?{' '}
        <Link
          href={`/login${redirectTo !== '/' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
          className="text-navy-500 font-semibold hover:underline"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}

export default function ReaderRegisterPage() {
  return (
    <Layout>
      <section className="py-16 px-4">
        <Suspense
          fallback={
            <div className="max-w-md mx-auto bg-white border border-charcoal-200 p-8 text-center text-sm text-charcoal-400">
              Loading registration form...
            </div>
          }
        >
          <ReaderRegisterForm />
        </Suspense>
      </section>
    </Layout>
  );
}
