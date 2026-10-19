import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  try {
    const { email, password, name } = await req.json();
    const cleanEmail = typeof email === 'string' ? email.trim() : '';

    if (!EMAIL_RE.test(cleanEmail) || typeof password !== 'string') {
      return NextResponse.json({ error: 'A valid email and password are required' }, { status: 400 });
    }
    if (password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: 'Password must be 8 to 128 characters' }, { status: 400 });
    }

    // Auto-confirmed to avoid SMTP rate limits. Never touch an existing account here:
    // this route is public, so updating a found user would let anyone reset their password.
    const admin = createAdminClient();
    const { data, error } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: typeof name === 'string' ? name.trim().slice(0, 100) : '',
      },
    });

    if (error) {
      const exists = /already|registered|exists/i.test(error.message);
      return NextResponse.json(
        { error: exists ? 'An account with this email already exists. Please sign in.' : error.message },
        { status: exists ? 409 : 400 }
      );
    }

    return NextResponse.json({ success: true, user: { id: data.user.id, email: data.user.email } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Signup failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
