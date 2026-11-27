'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { Mail, Send, CheckCircle2 } from 'lucide-react';
import { Layout } from '@/components/layout/Layout';
import { apiPost, ApiError } from '@/lib/api';

export default function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiPost('/api/contact', { name, email, subject, message });
      setSubmitted(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      toast.success('Message delivered to the editorial desk.');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <section className="py-10 sm:py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <div className="w-12 h-1 bg-burgundy-500 mb-4" />
            <p className="text-xs font-bold uppercase tracking-widest text-navy-500 mb-2">
              Get in Touch
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-charcoal-700 mb-3">
              Contact the Editorial Desk
            </h1>
            <p className="text-sm text-charcoal-500 leading-relaxed">
              Send reader feedback, factual corrections, research pitches, or press inquiries directly
              to The Policy Notebook.
            </p>
          </div>

          {submitted ? (
            <div className="bg-white border border-charcoal-200 p-6 sm:p-8 text-center">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" />
              <h2 className="font-serif text-2xl font-bold text-charcoal-700 mb-2">
                Thank you for writing to us
              </h2>
              <p className="text-sm text-charcoal-500 mb-6">
                Your note has been logged for review by our editorial team.
              </p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="btn-outline"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-charcoal-200 p-5 sm:p-8 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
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
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                  Subject
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Corrections, research inquiry, or feedback"
                  className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-charcoal-500 mb-1.5">
                  Message
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your message..."
                  className="w-full px-3.5 py-2.5 border border-charcoal-200 text-base sm:text-sm focus:outline-none focus:border-navy-500"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                <span className="inline-flex items-center gap-1.5 text-xs text-charcoal-400">
                  <Mail className="w-3.5 h-3.5 shrink-0" /> Messages go directly to the editorial desk
                </span>
                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 py-3 sm:py-2"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>
    </Layout>
  );
}
