'use client';

import { useState } from 'react';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { Mail, CheckCircle2 } from 'lucide-react';
import { apiPost, ApiError } from '@/lib/api';

export function NewsletterCTA() {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      toast.error('Please enter your email address.');
      return;
    }

    setIsSubmitting(true);
    try {
      await apiPost('/api/newsletter/subscribe', { email: trimmed });
      setSubscribedEmail(trimmed);
      setEmail('');
      toast.success('Subscribed to The Policy Notebook Weekly Briefing.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to subscribe right now.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="newsletter" className="py-12 sm:py-16 bg-navy-600 text-white">
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-cream-200 mb-3">
            <Mail className="w-4 h-4" />
            <span>The Policy Notebook Briefing</span>
          </div>

          <h2 className="font-serif text-2xl sm:text-4xl font-bold text-white mb-3 sm:mb-4 leading-tight">
            Stay Informed on Policy, Governance &amp; Strategy
          </h2>
          <p className="text-navy-100 text-sm sm:text-base leading-relaxed mb-7 sm:mb-8">
            Receive weekly dispatches featuring new long-form research, legislative explainers, and
            curated reading on Indian public policy and international affairs.
          </p>

          {subscribedEmail ? (
            <div className="inline-flex items-center gap-2.5 bg-navy-700 border border-navy-400 px-5 py-3.5 text-sm text-white">
              <CheckCircle2 className="w-5 h-5 text-emerald-300 flex-shrink-0" />
              <span>
                Thank you. <strong>{subscribedEmail}</strong> is subscribed to our briefing.
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-3 max-w-xl mx-auto"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email address"
                aria-label="Email address"
                className="flex-1 px-4 py-3.5 bg-white text-charcoal-700 placeholder-charcoal-400 text-base sm:text-sm focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-7 py-3.5 bg-burgundy-500 hover:bg-burgundy-600 disabled:opacity-60 text-white text-sm font-semibold uppercase tracking-wider transition-colors"
              >
                {isSubmitting ? 'Subscribing...' : 'Subscribe'}
              </button>
            </form>
          )}

          <p className="text-xs text-navy-200 mt-4">
            No spam. Unsubscribe anytime with a single click. Read our{' '}
            <Link href="/privacy" className="underline hover:text-white">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </section>
  );
}
