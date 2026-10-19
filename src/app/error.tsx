'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { reportClientError } from '@/lib/report-client-error';

// Next 16 error boundary: the recovery callback is `retry` (not the older `reset`).
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    reportClientError(error);
  }, [error]);

  // Server errors arrive with a digest that matches the server log line; show it so support can find it.
  const digest = typeof error === 'object' && error !== null && 'digest' in error ? String((error as { digest: unknown }).digest) : null;

  return (
    <main role="alert" className="min-h-screen bg-bg text-ink font-ui flex items-center justify-center p-6">
      <div className="max-w-md w-full flex flex-col gap-4 text-center items-center">
        <div className="w-14 h-16 rounded-t-full rounded-b-xl bg-surface-2 text-accent flex items-center justify-center font-display text-2xl font-bold">
          ص
        </div>
        <h1 className="m-0 font-display font-semibold text-title-lg">Something went wrong</h1>
        <p className="m-0 text-body text-muted leading-relaxed">
          This page hit an unexpected problem. Your notes and tasks are safe. Try again, or go back to your notes.
        </p>
        {digest && <p className="m-0 text-micro text-muted font-mono">Reference: {digest}</p>}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => retry()}
            className="h-11 px-5 rounded-xl border-0 bg-accent text-accent-ink text-body font-semibold cursor-pointer hover:opacity-90"
          >
            Try again
          </button>
          <Link
            href="/notes"
            className="h-11 px-5 rounded-xl border border-line bg-surface text-ink text-body font-medium flex items-center no-underline hover:bg-surface-2"
          >
            Go to notes
          </Link>
        </div>
      </div>
    </main>
  );
}
