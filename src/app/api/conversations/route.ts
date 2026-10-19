import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, unauthorized } from '@/lib/auth';
import { newId } from '@/lib/workspace';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { data, error } = await createAdminClient()
    .from('conversations')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false });

  if (error) {
    logError('conversations-fetch', error);
    return NextResponse.json({ error: 'Could not load conversations' }, { status: 500 });
  }
  return NextResponse.json({ conversations: data ?? [] });
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const body = await req.json().catch(() => ({}));
    const now = new Date().toISOString();
    const title = typeof body?.title === 'string' && body.title.trim() ? body.title.trim().slice(0, 80) : 'New conversation';

    // The id is always generated here; a client-chosen id could collide with another user's conversation.
    const { data, error } = await createAdminClient()
      .from('conversations')
      .insert({ id: newId('convo'), user_id: userId, title, created_at: now, updated_at: now })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return NextResponse.json({ conversation: data });
  } catch (err: unknown) {
    logError('conversation-create', err);
    return NextResponse.json({ error: 'Could not create the conversation' }, { status: 500 });
  }
}
