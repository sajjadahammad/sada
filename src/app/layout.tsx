import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Sada | صَدَى — AI Voice Notes & Task Agent (K2 Horizon + Jais ASR)',
  description: 'Turn Arabic and English voice notes into organized work with grounded K2 Horizon chat and internal task management.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#080c14] text-slate-100 antialiased selection:bg-indigo-500 selection:text-white">
        {children}
      </body>
    </html>
  );
}
