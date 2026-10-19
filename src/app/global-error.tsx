'use client';

import { useEffect } from 'react';
import './globals.css';
import { reportClientError } from '@/lib/report-client-error';

// Replaces the root layout when the layout itself fails, so it must render its own <html> and <body>.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-ink font-ui flex items-center justify-center p-6">
        <main role="alert" className="max-w-md w-full flex flex-col gap-4 text-center items-center">
          <h1 className="m-0 text-2xl font-semibold">Sada ran into a problem</h1>
          <p className="m-0 text-base opacity-70">Please reload the page. Your notes and tasks are safe.</p>
          <button
            type="button"
            onClick={() => retry()}
            className="h-11 px-5 rounded-xl border-0 bg-accent text-accent-ink font-semibold cursor-pointer"
          >
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
