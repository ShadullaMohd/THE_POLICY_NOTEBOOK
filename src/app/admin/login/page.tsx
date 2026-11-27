'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { apiGet, ApiError } from '@/lib/api';
import { PolicyNotebookIcon } from '@/components/ui/BrandIcon';
import { PasswordInput } from '@/components/ui/PasswordInput';

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, setupAdmin, user, isAuthenticated, features } = useAuth();

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [designatedAdminEmail, setDesignatedAdminEmail] = useState('');

  const [name, setName] = useState('');
  const [designation, setDesignation] = useState('Founding Editor');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user && user.role !== 'READER') {
      if (features.multiRoleWorkflow || user.role === 'ADMIN') {
        router.replace('/admin');
      }
    }
  }, [isAuthenticated, user, features.multiRoleWorkflow, router]);

  useEffect(() => {
    apiGet<{ needsSetup: boolean; designatedAdminEmail?: string }>('/api/auth/setup-status', {
      fresh: true,
    })
      .then((res) => {
        setNeedsSetup(res.needsSetup);
        if (res.needsSetup && res.designatedAdminEmail) {
          setDesignatedAdminEmail(res.designatedAdminEmail);
          setEmail(res.designatedAdminEmail);
        }
      })
      .catch(() => setNeedsSetup(false))
      .finally(() => setCheckingSetup(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (needsSetup) {
        await setupAdmin({
          name: name.trim(),
          email: email.trim(),
          password,
          designation: designation.trim(),
        });
        toast.success('Founding editor account initialized!');
        router.push('/admin');
      } else {
        const loggedIn = await login(email.trim(), password);
        if (loggedIn.role === 'READER') {
          toast.error('Reader accounts can sign in on the public site to like and comment.');
          router.push('/');
          return;
        }
        if (!features.multiRoleWorkflow && loggedIn.role !== 'ADMIN') {
          toast.error(
            'Solo Publisher Mode is active. Set MULTI_ROLE_WORKFLOW=true for additional staff logins.'
          );
          return;
        }
        toast.success(`Welcome back, ${loggedIn.author?.name || loggedIn.email}`);
        router.push('/admin');
      }
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-50 flex flex-col justify-center items-center px-4 py-12">
      <div className="max-w-md w-full bg-white border border-charcoal-200 p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center mb-3">
            <PolicyNotebookIcon className="w-10 h-10" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-burgundy-500">
            The Policy Notebook
          </p>
          <h1 className="font-serif text-2xl font-bold text-charcoal-700 mt-1">
            {needsSetup ? 'Set Admin Password' : 'Editorial Studio Sign In'}
          </h1>
          <p className="text-xs text-charcoal-400 mt-1">
            {needsSetup
              ? `Create the password for your Admin account (${designatedAdminEmail || 'Admin'}).`
              : features.multiRoleWorkflow
                ? '4-Role Newsroom Mode (Admin, Editor, Author, Contributor)'
                : 'Solo Publisher Mode (Administrator Access)'}
          </p>
        </div>

        {checkingSetup ? (
          <div className="py-8 text-center text-xs text-charcoal-400">
            Checking workspace configuration...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {needsSetup && (
              <>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                    Full Name *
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
                    Editorial Title
                  </label>
                  <input
                    type="text"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                    placeholder="Founding Editor"
                    className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
                  />
                </div>
              </>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500">
                  Editorial Email *
                </label>
                {needsSetup && designatedAdminEmail && (
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-navy-600 bg-navy-50 px-1.5 py-0.5 border border-navy-100">
                    Designated Admin
                  </span>
                )}
              </div>
              <input
                type="email"
                required
                readOnly={needsSetup && Boolean(designatedAdminEmail)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="editor@domain.com"
                className={`w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500 ${needsSetup && designatedAdminEmail ? 'bg-cream-100 text-charcoal-600 cursor-not-allowed' : ''
                  }`}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                {needsSetup ? 'Choose Password (min 8 chars) *' : 'Password *'}
              </label>
              <PasswordInput
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 8 characters)"
                className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-2.5 flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting
                ? 'Authenticating...'
                : needsSetup
                  ? 'Save Password & Enter Studio'
                  : 'Sign In to Editorial Studio'}
            </button>
          </form>
        )}

        <div className="mt-6 pt-5 border-t border-charcoal-100 flex items-center justify-between text-xs text-charcoal-400">
          <Link href="/" className="hover:text-navy-500">
            ← Return to Public Site
          </Link>
          {!features.multiRoleWorkflow && (
            <Link
              href="/login"
              className="text-navy-500 font-medium inline-flex items-center gap-1 hover:underline"
            >
              Reader Sign In <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
