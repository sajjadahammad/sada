import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient, Session } from '@supabase/supabase-js';
import { watchSession } from '@/lib/supabase/session-monitor';

type Auth = SupabaseClient['auth'];
let notify: Parameters<Auth['onAuthStateChange']>[0];
let stop: () => void;
const getUser = vi.fn();
const unsubscribe = vi.fn();
const revoked = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.stubGlobal('window', new EventTarget());
  getUser.mockResolvedValue({ data: { user: {} }, error: null });
  const auth = {
    getUser,
    onAuthStateChange: (callback: typeof notify) => {
      notify = callback;
      return { data: { subscription: { unsubscribe } } };
    },
  } as unknown as Auth;
  stop = watchSession(auth, revoked);
});

afterEach(() => {
  stop();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('session monitor', () => {
  it('checks signed-in sessions and reports revocation only once', async () => {
    notify('INITIAL_SESSION', {} as Session);
    getUser.mockResolvedValue({ error: { code: 'session_not_found' } });
    await vi.advanceTimersByTimeAsync(30_000);
    expect(getUser).toHaveBeenCalledTimes(1);
    expect(revoked).toHaveBeenCalledTimes(1);
  });

  it('ignores anonymous visitors and temporary network errors', async () => {
    await vi.advanceTimersByTimeAsync(15_000);
    expect(getUser).not.toHaveBeenCalled();
    notify('SIGNED_IN', {} as Session);
    getUser.mockRejectedValueOnce(new Error('offline'));
    await vi.advanceTimersByTimeAsync(15_000);
    getUser.mockResolvedValue({ error: { status: 503 } });
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(0);
    expect(revoked).not.toHaveBeenCalled();
  });

  it('handles SDK sign-out after an automatic refresh fails', () => {
    notify('INITIAL_SESSION', {} as Session);
    notify('SIGNED_OUT', null);
    notify('SIGNED_OUT', null);
    expect(revoked).toHaveBeenCalledTimes(1);
  });

  it('does not show the warning for an intentional sign-out', async () => {
    notify('INITIAL_SESSION', {} as Session);
    window.dispatchEvent(new Event('sada:sign-out'));
    notify('SIGNED_OUT', null);
    await vi.advanceTimersByTimeAsync(15_000);
    expect(revoked).not.toHaveBeenCalled();
    expect(unsubscribe).toHaveBeenCalled();
  });

  it('ignores in-flight checks after cleanup', async () => {
    notify('INITIAL_SESSION', {} as Session);
    let resolve!: (value: unknown) => void;
    getUser.mockReturnValue(new Promise((done) => { resolve = done; }));
    window.dispatchEvent(new Event('focus'));
    stop();
    resolve({ error: { code: 'session_not_found' } });
    await vi.advanceTimersByTimeAsync(0);
    expect(revoked).not.toHaveBeenCalled();
  });
});
