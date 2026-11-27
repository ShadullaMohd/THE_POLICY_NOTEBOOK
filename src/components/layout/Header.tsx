'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Search, Menu, X, LogOut, User as UserIcon } from 'lucide-react';
import { SearchOverlay } from '@/components/ui/SearchOverlay';
import { PolicyNotebookIcon } from '@/components/ui/BrandIcon';
import { useAuth } from '@/context/AuthContext';

export function Header() {
  const { isAuthenticated, user, features, navCategories, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [showStickyBrand, setShowStickyBrand] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    ...(navCategories.length > 0 ? [{ label: 'Home', to: '/' }] : []),
    ...navCategories.map((cat) => ({
      label: cat.name,
      to: `/category/${cat.slug}`,
    })),
    { label: 'About Us', to: '/about' },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    // Hysteresis + constant-height sticky bar avoids any scroll-height feedback loop
    const onScroll = () => {
      const y = window.scrollY;
      setShowStickyBrand((prev) => (prev ? y > 80 : y > 130));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const handleSubscribeClick = () => {
    const el = document.getElementById('newsletter');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    } else {
      router.push('/#newsletter');
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      {/* Top edition bar + Desktop masthead scroll naturally so sticky nav never resizes flow height */}
      <div className="bg-cream-50">
        <div className="border-b border-charcoal-100 bg-white h-9">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3 text-xs text-charcoal-400">
            <div className="flex items-center gap-3 min-w-0">
              <span className="font-medium text-charcoal-600 truncate">{todayFormatted}</span>
              <span className="hidden sm:inline text-charcoal-300">|</span>
              <span className="hidden md:inline uppercase tracking-widest text-[11px] text-navy-500 font-semibold whitespace-nowrap">
                Independent Policy Research &amp; Journalism
              </span>
            </div>
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <Link
                href="/editorial-standards"
                className="hidden sm:inline hover:text-navy-500 transition-colors"
              >
                Editorial Standards
              </Link>
              <Link href="/contact" className="hover:text-navy-500 transition-colors">
                Contact
              </Link>
            </div>
          </div>
        </div>

        <div className="hidden lg:block border-b border-charcoal-100">
          <div className="max-w-wide mx-auto px-4 sm:px-6 lg:px-8 py-5 flex items-center justify-between">
            <div className="flex items-center gap-3 w-48">
              <button
                type="button"
                onClick={() => setSearchOpen(true)}
                className="inline-flex items-center gap-2 text-sm text-charcoal-500 hover:text-navy-500 transition-colors"
                aria-label="Search articles"
              >
                <Search className="w-4 h-4" />
                <span>Search</span>
              </button>
            </div>

            <Link href="/" className="text-center group">
              <div className="flex items-center justify-center gap-2.5">
                <PolicyNotebookIcon className="w-8 h-8" />
                <span className="font-serif font-bold tracking-tight text-charcoal-700 group-hover:text-navy-500 transition-colors text-3xl lg:text-4xl">
                  The Policy Notebook
                </span>
              </div>
              <p className="text-[11px] uppercase tracking-[0.22em] text-charcoal-400 mt-1">
                Policy Research &amp; Analysis
              </p>
            </Link>

            <div className="flex items-center justify-end gap-2.5 w-64">
              {features.readerEngagementEnabled && (
                <div className="flex items-center gap-2">
                  {isAuthenticated && user ? (
                    <>
                      {user.role === 'ADMIN' && (
                        <Link
                          href="/admin"
                          className="px-2.5 py-1.5 border border-charcoal-200 bg-white text-xs font-semibold text-navy-500 hover:border-navy-500"
                        >
                          CMS
                        </Link>
                      )}
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-charcoal-600 max-w-[110px] truncate">
                        <UserIcon className="w-3.5 h-3.5 text-navy-500 flex-shrink-0" />
                        <span className="truncate">
                          {user.author?.name || user.displayName || user.email}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="p-1.5 text-charcoal-500 hover:text-burgundy-500"
                        title="Sign Out"
                        aria-label="Sign Out"
                      >
                        <LogOut className="w-4 h-4" />
                      </button>
                    </>
                  ) : (
                    <Link
                      href="/login"
                      className="px-3 py-1.5 border border-charcoal-200 bg-white text-charcoal-700 text-xs font-semibold hover:border-navy-500 hover:text-navy-500 transition-colors"
                    >
                      Sign In
                    </Link>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={handleSubscribeClick}
                className="px-4 py-2 bg-navy-500 text-white text-sm font-medium tracking-wide hover:bg-navy-600 transition-colors"
              >
                Subscribe
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Constant-height sticky navigation header (zero height transition = zero scroll jitter) */}
      <header className="bg-cream-50/95 backdrop-blur-sm border-b border-charcoal-200 sticky top-0 z-40">
        {/* Mobile fixed-height header */}
        <div className="flex lg:hidden items-center justify-between h-14 px-3 sm:px-4 gap-2">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="min-w-[44px] min-h-[44px] -ml-2 flex items-center justify-center text-charcoal-600 hover:text-navy-500 shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <Link href="/" className="flex items-center gap-2 min-w-0 flex-1 justify-center sm:justify-start">
            <PolicyNotebookIcon className="w-6 h-6 shrink-0" />
            <span className="font-serif font-bold tracking-tight text-charcoal-700 text-base sm:text-xl truncate">
              The Policy Notebook
            </span>
          </Link>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="min-w-[40px] min-h-[44px] flex items-center justify-center text-charcoal-600 hover:text-navy-500"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleSubscribeClick}
              className="px-3 py-2 bg-navy-500 text-white text-xs font-medium tracking-wide hover:bg-navy-600 transition-colors shrink-0"
            >
              Subscribe
            </button>
          </div>
        </div>

        {/* Mobile one-tap horizontal section switcher */}
        {navItems.length > 0 && (
          <nav
            aria-label="Mobile quick sections"
            className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar px-3 sm:px-4 py-2 border-t border-charcoal-100 bg-white/90"
          >
            {navItems.map((item) => {
              const isActive =
                item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <Link
                  key={`mob-${item.to}`}
                  href={item.to}
                  className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap rounded-sm border transition-colors shrink-0 ${
                    isActive
                      ? 'bg-navy-500 text-white border-navy-500 font-semibold'
                      : 'bg-cream-50 text-charcoal-600 border-charcoal-200 hover:border-navy-400'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        {/* Desktop fixed-height sticky navigation bar */}
        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center justify-between h-12 max-w-wide mx-auto px-4 sm:px-6 lg:px-8 gap-4"
        >
          <Link
            href="/"
            aria-label="The Policy Notebook Home"
            className={`flex items-center gap-2 shrink-0 transition-opacity duration-150 ${
              showStickyBrand ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <PolicyNotebookIcon className="w-5 h-5" />
          </Link>

          <div className="flex items-center justify-center gap-5 overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const isActive =
                item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
              return (
                <Link
                  key={item.to}
                  href={item.to}
                  className={`text-[13px] font-medium whitespace-nowrap transition-colors pb-0.5 ${
                    isActive
                      ? 'text-burgundy-500 border-b-2 border-burgundy-500 font-semibold'
                      : 'text-charcoal-600 hover:text-navy-500'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div
            className={`flex items-center gap-2 shrink-0 transition-opacity duration-150 ${
              showStickyBrand ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-1.5 text-charcoal-500 hover:text-navy-500"
              aria-label="Search articles"
            >
              <Search className="w-4 h-4" />
            </button>
          </div>
        </nav>
      </header>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-charcoal-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-80 max-w-[85vw] bg-cream-50 h-full overflow-y-auto shadow-xl flex flex-col justify-between p-6 z-10">
            <div>
              <div className="flex items-center justify-between border-b border-charcoal-200 pb-4 mb-5">
                <span className="inline-flex items-center gap-2 font-serif text-lg font-bold text-charcoal-700">
                  <PolicyNotebookIcon className="w-6 h-6" />
                  <span>The Policy Notebook</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 text-charcoal-500"
                  aria-label="Close menu"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <nav className="flex flex-col space-y-1">
                {navItems.map((item) => {
                  const isActive =
                    item.to === '/' ? pathname === '/' : pathname.startsWith(item.to);
                  return (
                    <Link
                      key={item.to}
                      href={item.to}
                      className={`py-2.5 px-3 text-base font-medium border-b border-charcoal-100 ${
                        isActive
                          ? 'text-burgundy-500 font-semibold bg-burgundy-50/40'
                          : 'text-charcoal-600'
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-6 mt-6 border-t border-charcoal-200 space-y-3">
              {features.readerEngagementEnabled && (
                <div className="pb-3 border-b border-charcoal-100 space-y-2">
                  {isAuthenticated && user ? (
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-charcoal-700 truncate">
                        {user.author?.name || user.displayName || user.email}
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="text-burgundy-500 font-semibold"
                      >
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      <Link
                        href="/login"
                        className="py-2 text-center border border-charcoal-200 bg-white text-xs font-semibold text-charcoal-700"
                      >
                        Sign In
                      </Link>
                      <Link
                        href="/register"
                        className="py-2 text-center border border-navy-500 text-xs font-semibold text-navy-500"
                      >
                        Register
                      </Link>
                    </div>
                  )}
                </div>
              )}
              <Link
                href="/editorial-standards"
                className="block text-sm text-charcoal-500 hover:text-navy-500"
              >
                Editorial Standards &amp; Ethics
              </Link>
              <Link href="/contact" className="block text-sm text-charcoal-500 hover:text-navy-500">
                Contact &amp; Submissions
              </Link>
              <button
                type="button"
                onClick={handleSubscribeClick}
                className="w-full py-2.5 bg-navy-500 text-white text-sm font-medium"
              >
                Subscribe to Briefing
              </button>
            </div>
          </aside>
        </div>
      )}

      {searchOpen && <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />}
    </>
  );
}
