import { NextRequest, NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { createClient } from '@/lib/supabase/server';
import { safeNext } from '@/lib/safe-next';
import { logWarn } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Landing point of every Supabase email link (signup confirmation, password reset). Exchanges the one-time
 * code for a session cookie, then sends the person on. Supports both the PKCE `code` flow and the
 * `token_hash` flow used by custom email templates.
 */
export async function GET(req: NextRequest) {
  const { searchParams, origin } = new URL(req.url);
  const base = process.env.NEXT_PUBLIC_APP_URL || origin;
  const next = safeNext(searchParams.get('next'));

  const code = searchParams.get('code');
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type') as EmailOtpType | null;

  let failure: string | null = 'missing_code';
  try {
    const supabase = await createClient();
    if (code) {
      failure = (await supabase.auth.exchangeCodeForSession(code)).error?.message ?? null;
    } else if (tokenHash && type) {
      failure = (await supabase.auth.verifyOtp({ type, token_hash: tokenHash })).error?.message ?? null;
    }
    if (!failure) {
      failure = (await supabase.auth.signOut({ scope: 'others' })).error?.message ?? null;
    }
  } catch (err) {
    failure = err instanceof Error ? err.message : 'unknown';
  }

  if (failure) {
    logWarn('auth-callback', 'Email link could not be used', { reason: failure });
    return NextResponse.redirect(`${base}/sign-in?error=link`);
  }
  return NextResponse.redirect(`${base}${next}`);
}
