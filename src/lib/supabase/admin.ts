import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * Service-role client: bypasses RLS, so every query through it MUST be scoped to the
 * authenticated user (`.eq('user_id', userId)`). It never falls back to the publishable key.
 */
export function createAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SECRET_KEY must be set');
  }

  return createSupabaseClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
