import type { Metadata } from 'next';
import { Playfair_Display, Inter, JetBrains_Mono } from 'next/font/google';
import { Providers } from '@/components/layout/Providers';
import { getAppFeatures } from '@/lib/features';
import { queryPublishedCategories, queryPublishedFormats } from '@/lib/queries';
import './globals.css';

export const revalidate = 60;

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'The Policy Notebook — Policy Research & Analysis',
    template: '%s | The Policy Notebook',
  },
  description:
    'Independent Indian policy research, governance analysis, economics, international relations, and explanatory journalism.',
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [{ url: '/icon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-icon.svg', type: 'image/svg+xml' }],
  },
  openGraph: {
    siteName: 'The Policy Notebook',
    type: 'website',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const initialFeatures = getAppFeatures();
  const [initialNavCategories, initialPublishedFormats] = await Promise.all([
    queryPublishedCategories().catch(() => []),
    queryPublishedFormats().catch(() => []),
  ]);

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${playfair.variable} ${inter.variable} ${jetbrainsMono.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-cream-50 text-charcoal-500 antialiased font-sans"
      >
        <Providers
          initialFeatures={initialFeatures}
          initialNavCategories={initialNavCategories}
          initialPublishedFormats={initialPublishedFormats}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}
