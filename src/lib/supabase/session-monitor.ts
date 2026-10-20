import type { SupabaseClient } from '@supabase/supabase-js';

/** Network failures must never be mistaken for a revoked session. */
export function watchSession(auth: SupabaseClient['auth'], onRevoked: () => void) {
  let active = false;
  let stopped = false;
  let checking = false;
  const { data: { subscription } } = auth.onAuthStateChange((event, session) => {
    if (session) active = true;
    if (event === 'SIGNED_OUT' && active && !stopped) {
      stopped = true;
      onRevoked();
    }
  });

  const check = async () => {
    if (!active || stopped || checking) return;
    checking = true;
    try {
      const { error } = await auth.getUser();
      if (!stopped && error && ['session_not_found', 'session_expired', 'refresh_token_not_found', 'refresh_token_already_used'].includes(error.code ?? '')) {
        stopped = true;
        onRevoked();
      }
    } catch {
      // Retry transient connection failures on the next check.
    } finally {
      checking = false;
    }
  };
  const timer = setInterval(check, 15_000);
  window.addEventListener('focus', check);
  const stop = () => {
    stopped = true;
    clearInterval(timer);
    window.removeEventListener('focus', check);
    window.removeEventListener('sada:sign-out', stop);
    subscription.unsubscribe();
  };
  window.addEventListener('sada:sign-out', stop);
  return stop;
}
