import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-bg text-ink font-ui flex items-center justify-center p-6">
      <div className="max-w-md w-full flex flex-col gap-4 text-center items-center">
        <div className="w-14 h-16 rounded-t-full rounded-b-xl bg-surface-2 text-accent flex items-center justify-center font-display text-2xl font-bold">
          ص
        </div>
        <h1 className="m-0 font-display font-semibold text-title-lg">Page not found</h1>
        <p className="m-0 text-body text-muted leading-relaxed">That page doesn&apos;t exist, or it was moved.</p>
        <Link
          href="/notes"
          className="h-11 px-5 rounded-xl border-0 bg-accent text-accent-ink text-body font-semibold flex items-center no-underline hover:opacity-90"
        >
          Go to notes
        </Link>
      </div>
    </main>
  );
}
