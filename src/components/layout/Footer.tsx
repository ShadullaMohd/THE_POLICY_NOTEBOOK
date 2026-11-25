import Link from 'next/link';
import { Rss } from 'lucide-react';
import { PolicyNotebookIcon } from '@/components/ui/BrandIcon';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-charcoal-700 text-charcoal-200 border-t-4 border-navy-500 mt-16">
      <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div className="lg:col-span-1">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 font-serif text-2xl font-bold text-white tracking-tight"
            >
              <PolicyNotebookIcon className="w-7 h-7" variant="light" />
              <span>The Policy Notebook</span>
            </Link>
            <p className="text-xs uppercase tracking-[0.2em] text-charcoal-300 mt-1 mb-4">
              Policy Research &amp; Analysis
            </p>
            <p className="text-sm text-charcoal-300 leading-relaxed mb-4">
              An independent digital publication dedicated to evidence-based journalism, governance
              research, macroeconomic analysis, and international affairs from India.
            </p>
            <p className="text-xs text-charcoal-400 leading-relaxed">
              Note: Sample articles and author profiles currently displayed on this website serve as
              demonstration content for platform evaluation.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Sections
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/category/governance" className="hover:text-white transition-colors">Governance</Link></li>
              <li><Link href="/category/public-policy" className="hover:text-white transition-colors">Public Policy</Link></li>
              <li><Link href="/category/economy" className="hover:text-white transition-colors">Economy</Link></li>
              <li><Link href="/category/international-relations" className="hover:text-white transition-colors">International Relations</Link></li>
              <li><Link href="/category/geopolitics" className="hover:text-white transition-colors">Geopolitics</Link></li>
              <li><Link href="/category/technology-society" className="hover:text-white transition-colors">Technology &amp; Society</Link></li>
              <li><Link href="/category/opinion" className="hover:text-white transition-colors">Opinion</Link></li>
              <li><Link href="/category/explainers" className="hover:text-white transition-colors">Explainers</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Publication
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/about" className="hover:text-white transition-colors">About The Policy Notebook</Link></li>
              <li><Link href="/editorial-standards" className="hover:text-white transition-colors">Editorial Policy &amp; Standards</Link></li>
              <li><Link href="/editorial-standards#corrections" className="hover:text-white transition-colors">Corrections Policy</Link></li>
              <li><Link href="/editorial-standards#fact-checking" className="hover:text-white transition-colors">Fact-Checking &amp; Methodology</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">Contact &amp; Submissions</Link></li>
              <li><Link href="/search" className="hover:text-white transition-colors">Search Archive</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white mb-4">
              Connect &amp; Legal
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/rss.xml"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 hover:text-white transition-colors"
                >
                  <Rss className="w-4 h-4 text-burgundy-400" /> RSS Feed
                </a>
              </li>
              <li><a href="https://twitter.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">X (Twitter)</a></li>
              <li><a href="https://linkedin.com" target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors">LinkedIn</a></li>
              <li><Link href="/#newsletter" className="hover:text-white transition-colors">Weekly Briefing Newsletter</Link></li>
              <li className="pt-2 border-t border-charcoal-600"><Link href="/privacy" className="hover:text-white transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-white transition-colors">Terms of Use</Link></li>
              <li><Link href="/admin" className="text-charcoal-400 hover:text-white transition-colors">Editorial CMS</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-charcoal-600 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-charcoal-400">
          <p>
            © {year} The Policy Notebook. All rights reserved. Independent Indian policy research and
            journalism.
          </p>
          <p>New Delhi • India</p>
        </div>
      </div>
    </footer>
  );
}
