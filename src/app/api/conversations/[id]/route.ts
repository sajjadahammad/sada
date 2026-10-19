import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ error: 'Conversation not found' }, { status: 404 });

export async function GET(_req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { id } = await context.params;
  if (!isSafeId(id)) return notFound();

  try {
    const db = createAdminClient();
    const { data: conversation } = await db
      .from('conversations')
      .select('*')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle();
    if (!conversation) return notFound();

    const { data: messages, error } = await db
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);

    // The approval stored on a message is a snapshot from when it was sent; the approvals table
    // holds the user's actual decision, so a reload shows "Saved"/"Rejected" instead of pending again.
    const approvalIds = (messages ?? []).map((m) => m.approval?.id).filter((x): x is string => typeof x === 'string');
    if (approvalIds.length > 0) {
      const { data: rows } = await db.from('approvals').select('id, status').eq('user_id', userId).in('id', approvalIds);
      const status = new Map((rows ?? []).map((r: { id: string; status: string }) => [r.id, r.status]));
      for (const m of messages ?? []) {
        if (m.approval?.id && status.has(m.approval.id)) m.approval = { ...m.approval, decision: status.get(m.approval.id) };
      }
    }

    return NextResponse.json({ conversation, messages: messages ?? [] });
  } catch (err) {
    logError('conversation-fetch', err);
    return NextResponse.json({ error: 'Could not load the conversation' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { id } = await context.params;
  if (!isSafeId(id)) return notFound();

  const { error } = await createAdminClient().from('conversations').delete().eq('id', id).eq('user_id', userId);
  if (error) {
    logError('conversation-delete', error);
    return NextResponse.json({ error: 'Could not delete the conversation' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
