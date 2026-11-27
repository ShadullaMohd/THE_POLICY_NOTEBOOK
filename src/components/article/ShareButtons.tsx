'use client';

import { useState, useEffect } from 'react';
import { Link2, Check, Mail, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';

export function ShareButtons({ title, url }: { title: string; url?: string }) {
  const [copied, setCopied] = useState(false);
  const [shareUrl, setShareUrl] = useState(url || '');

  useEffect(() => {
    if (!url && typeof window !== 'undefined') {
      setShareUrl(window.location.href);
    }
  }, [url]);

  const encodedUrl = encodeURIComponent(shareUrl);
  const encodedTitle = encodeURIComponent(title);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl || window.location.href);
      setCopied(true);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Unable to copy link');
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-charcoal-400 mr-1">
        <Share2 className="w-3.5 h-3.5" /> Share:
      </span>

      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] border border-charcoal-200 bg-white text-xs text-charcoal-600 hover:border-navy-500 hover:text-navy-500 transition-colors"
        title="Copy article link"
      >
        {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Link2 className="w-3.5 h-3.5" />}
        <span>{copied ? 'Copied' : 'Copy Link'}</span>
      </button>

      <a
        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center px-3 py-1.5 min-h-[36px] border border-charcoal-200 bg-white text-xs text-charcoal-600 hover:border-navy-500 hover:text-navy-500 transition-colors"
      >
        X / Twitter
      </a>

      <a
        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center px-3 py-1.5 min-h-[36px] border border-charcoal-200 bg-white text-xs text-charcoal-600 hover:border-navy-500 hover:text-navy-500 transition-colors"
      >
        LinkedIn
      </a>

      <a
        href={`https://api.whatsapp.com/send?text=${encodedTitle}%20${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center px-3 py-1.5 min-h-[36px] border border-charcoal-200 bg-white text-xs text-charcoal-600 hover:border-navy-500 hover:text-navy-500 transition-colors"
      >
        WhatsApp
      </a>

      <a
        href={`mailto:?subject=${encodedTitle}&body=${encodedUrl}`}
        className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[36px] border border-charcoal-200 bg-white text-xs text-charcoal-600 hover:border-navy-500 hover:text-navy-500 transition-colors"
      >
        <Mail className="w-3.5 h-3.5" />
        <span>Email</span>
      </a>
    </div>
  );
}
