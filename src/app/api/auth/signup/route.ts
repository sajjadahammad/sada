import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const { email, password, name } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: 'Email and password are required' }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Check if user already exists
    const { data: userList } = await admin.auth.admin.listUsers();
    const existingUser = userList?.users?.find(
      (u) => u.email?.toLowerCase() === email.trim().toLowerCase()
    );

    if (existingUser) {
      // If user exists, ensure they are confirmed and update password if needed
      await admin.auth.admin.updateUserById(existingUser.id, {
        email_confirm: true,
        password,
      });
      return NextResponse.json({
        success: true,
        user: existingUser,
        message: 'Account confirmed successfully',
      });
    }

    // 2. Create user with email_confirm: true directly bypassing SMTP rate limits
    const { data, error } = await admin.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: {
        full_name: name?.trim() || '',
      },
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      user: data.user,
      message: 'Account created and confirmed successfully',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Signup failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
