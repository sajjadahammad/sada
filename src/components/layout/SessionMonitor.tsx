'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { watchSession } from '@/lib/supabase/session-monitor';

export function SessionMonitor() {
  const [revoked, setRevoked] = useState(false);

  useEffect(() => watchSession(createClient().auth, () => setRevoked(true)), []);

  useEffect(() => {
    if (!revoked) return;
    // Clear only this browser: the newer login must stay signed in.
    void createClient().auth.signOut({ scope: 'local' });
    const timer = setTimeout(() => window.location.replace('/sign-in'), 3000);
    return () => clearTimeout(timer);
  }, [revoked]);

  if (!revoked) return null;
  return (
    <div role="alert" className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] max-w-[calc(100%-2rem)] rounded-xl border border-line bg-surface p-4 text-ink shadow-xl">
      Your session has ended. Your account may have been signed in on another device. Redirecting to sign in…
    </div>
  );
}
