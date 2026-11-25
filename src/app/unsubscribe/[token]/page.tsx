'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { CheckCircle2, AlertCircle } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { apiGet, ApiError } from '@/lib/api';

export default function UnsubscribePage() {
  const params = useParams<{ token: string }>();
  const token = params?.token;

  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!token) return;
    apiGet<{ email: string }>(`/api/newsletter/unsubscribe/${encodeURIComponent(token)}`)
      .then((res) => {
        setStatus('success');
        setMessage(`${res.email} has been unsubscribed from The Policy Notebook Weekly Briefing.`);
      })
      .catch((err) => {
        setStatus('error');
        setMessage(
          err instanceof ApiError ? err.message : 'Invalid or expired unsubscribe token.'
        );
      });
  }, [token]);

  return (
    <Layout>
      <section className="py-20">
        <div className="max-w-lg mx-auto px-4 text-center bg-white border border-charcoal-200 p-10">
          {status === 'loading' && (
            <p className="text-sm text-charcoal-400">Processing your unsubscribe request...</p>
          )}
          {status === 'success' && (
            <>
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
              <h1 className="font-serif text-2xl font-bold text-charcoal-700 mb-2">
                Unsubscribed Successfully
              </h1>
              <p className="text-sm text-charcoal-500 mb-6">{message}</p>
              <Link href="/" className="btn-primary">
                Return to Home
              </Link>
            </>
          )}
          {status === 'error' && (
            <>
              <AlertCircle className="w-10 h-10 text-burgundy-500 mx-auto mb-3" />
              <h1 className="font-serif text-2xl font-bold text-charcoal-700 mb-2">
                Unsubscribe Link Invalid
              </h1>
              <p className="text-sm text-charcoal-500 mb-6">{message}</p>
              <Link href="/" className="btn-outline">
                Return to Home
              </Link>
            </>
          )}
        </div>
      </section>
    </Layout>
  );
}
