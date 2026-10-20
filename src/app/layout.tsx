import type { Metadata, Viewport } from 'next';
import { Reem_Kufi, Readex_Pro, Amiri } from 'next/font/google';
import { SafeAnalytics } from '@/components/layout/SafeAnalytics';
import './globals.css';
import { ModelHydrator } from '@/components/layout/ModelHydrator';
import { SessionMonitor } from '@/components/layout/SessionMonitor';

const reemKufi = Reem_Kufi({
  subsets: ['latin', 'arabic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-reem-kufi',
  display: 'swap',
});

const readexPro = Readex_Pro({
  subsets: ['latin', 'arabic'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-readex-pro',
  display: 'swap',
});

const amiri = Amiri({
  subsets: ['latin', 'arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0E5C55' },
    { media: '(prefers-color-scheme: dark)', color: '#10302D' },
  ],
};

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://sada.studio';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'Sada - Turn Client Voice Notes into Organized Work',
    template: '%s | Sada',
  },
  description:
    'Turn Arabic and English voice notes into editable, searchable transcripts, chat with your notes with IFM K2 Horizon, and execute approved action items.',
  applicationName: 'Sada',
  authors: [{ name: 'Sada Studio', url: APP_URL }],
  generator: 'Next.js',
  keywords: [
    'voice notes',
    'AI transcription',
    'Jais ASR',
    'K2 Horizon',
    'Arabic speech to text',
    'Arabic dialect transcription',
    'Khaleeji dialect',
    'AI agent workspace',
    'task extraction',
    'bilingual notes',
    'MBZUAI',
  ],
  referrer: 'origin-when-cross-origin',
  creator: 'Sada Studio',
  publisher: 'Sada Studio',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'Sada — Turn Client Voice Notes into Organized Work',
    description:
      'Turn Arabic and English voice notes into editable, searchable transcripts, chat with your notes and execute approved workflows.',
    url: APP_URL,
    siteName: 'Sada',
    locale: 'en_US',
    alternateLocale: ['ar_AE'],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sada - Turn Client Voice Notes into Organized Work',
    description:
      'Turn Arabic and English client voice notes into organized work and actionable checklists with AI.',
    creator: '@sadastudio',
    site: '@sadastudio',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  icons: {
    icon: [
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico' },
    ],
    shortcut: ['/favicon.svg'],
    apple: [
      { url: '/apple-icon.svg', type: 'image/svg+xml' },
    ],
  },
  manifest: '/manifest.webmanifest',
  category: 'productivity',
};

const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  name: 'Sada',
  alternateName: 'صَدى',
  url: APP_URL,
  description:
    'Turn Arabic and English voice notes into editable, searchable transcripts, chat with your notes, and execute approved workflows.',
  applicationCategory: 'ProductivityApplication',
  operatingSystem: 'All',
  inLanguage: ['en', 'ar'],
  offers: {
    '@type': 'Offer',
    price: '0',
    priceCurrency: 'USD',
  },
  featureList: [
    'Arabic & English speech-to-text with Jais-ASR',
    'Agentic note reasoning with IFM K2 Horizon 375B',
    'Automatic action item extraction',
    'Bilingual dialect processing',
    'Audio player with interactive transcript seeking',
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="light"
      suppressHydrationWarning
      className={`${reemKufi.variable} ${readexPro.variable} ${amiri.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const saved = localStorage.getItem('sada_theme');
                const pref = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                const theme = saved || pref;
                document.documentElement.setAttribute('data-theme', theme);
              } catch (e) {}
            `,
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body className="min-h-screen bg-bg text-ink font-ui antialiased selection:bg-accent-soft selection:text-accent-text">
        <ModelHydrator />
        <SessionMonitor />
        {children}
        <SafeAnalytics />
      </body>
    </html>
  );
}
