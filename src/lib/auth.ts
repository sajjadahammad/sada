import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/** Authenticated user id from the session cookie, or null. Every API route must gate on this. */
export async function getUserId(): Promise<string | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

export const unauthorized = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

/** Ids are interpolated into storage paths and filters, so only accept plain tokens. */
export const isSafeId = (id: unknown): id is string =>
  typeof id === 'string' && /^[A-Za-z0-9_-]{1,80}$/.test(id);
