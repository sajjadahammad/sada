import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { newId } from '@/lib/workspace';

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
    console.error('Conversation fetch error:', err);
    return NextResponse.json({ error: 'Could not load the conversation' }, { status: 500 });
  }
}

export async function POST(req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { id } = await context.params;
  if (!isSafeId(id)) return notFound();

  try {
    const body = await req.json().catch(() => null);
    const { role, content, meta, steps, citations, approval, reasoning, model } = body ?? {};

    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string' || !content.trim()) {
      return NextResponse.json({ error: 'A user/assistant role and non-empty content are required' }, { status: 400 });
    }

    const db = createAdminClient();
    const now = new Date().toISOString();

    const { data: convo } = await db.from('conversations').select('id, user_id').eq('id', id).maybeSingle();
    if (convo && convo.user_id !== userId) return notFound();
    if (!convo) {
      const { error } = await db.from('conversations').insert({
        id,
        user_id: userId,
        title: role === 'user' ? content.trim().slice(0, 45) : 'Conversation',
        created_at: now,
        updated_at: now,
      });
      if (error) throw new Error(error.message);
    }

    // Server-generated id: client ids (user_<ms>) collide across users on the shared primary key.
    const row = {
      id: newId('msg'),
      conversation_id: id,
      role,
      content: content.slice(0, 50_000),
      meta: typeof meta === 'string' ? meta.slice(0, 200) : null,
      steps: Array.isArray(steps) ? steps : null,
      citations: Array.isArray(citations) ? citations : null,
      approval: approval && typeof approval === 'object' ? approval : null,
      reasoning: typeof reasoning === 'string' ? reasoning.slice(0, 50_000) : null,
      model: typeof model === 'string' ? model.slice(0, 100) : null,
      created_at: now,
    };
    let { data: inserted, error } = await db.from('chat_messages').insert(row).select().single();
    if (error && (error.code === 'PGRST204' || error.code === '42703') && /model/.test(error.message)) {
      // schema.sql not re-run yet (no `model` column): save the message anyway rather than lose it.
      const { model: _unsaved, ...withoutModel } = row;
      ({ data: inserted, error } = await db.from('chat_messages').insert(withoutModel).select().single());
    }
    if (error) throw new Error(error.message);

    await db.from('conversations').update({ updated_at: now }).eq('id', id).eq('user_id', userId);
    return NextResponse.json({ message: inserted });
  } catch (err: unknown) {
    console.error('Message save error:', err);
    return NextResponse.json({ error: 'Could not save the message' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { id } = await context.params;
  if (!isSafeId(id)) return notFound();

  const { error } = await createAdminClient().from('conversations').delete().eq('id', id).eq('user_id', userId);
  if (error) {
    console.error('Conversation delete error:', error);
    return NextResponse.json({ error: 'Could not delete the conversation' }, { status: 500 });
  }
  return NextResponse.json({ success: true });
}
