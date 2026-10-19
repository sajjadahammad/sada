import { createAdminClient } from '@/lib/supabase/admin';
import { newId } from '@/lib/workspace';
import type { LiveApproval, StepView } from '@/lib/chat-shapes';

// Chat history is written by the server, not the browser: a closed tab, a dropped connection or a
// forged request can't lose or fabricate a message.

export async function ownsConversation(userId: string, conversationId: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from('conversations')
    .select('id')
    .eq('id', conversationId)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return !!data;
}

export interface NewChatMessage {
  role: 'user' | 'assistant';
  content: string;
  meta?: string | null;
  steps?: StepView[] | null;
  citations?: Array<{ noteId: string; title: string }> | null;
  approval?: LiveApproval | null;
  reasoning?: string | null;
  model?: string | null;
}

/** Caller must have verified ownership of the conversation (see ownsConversation). */
export async function saveMessage(conversationId: string, m: NewChatMessage): Promise<void> {
  const db = createAdminClient();
  const now = new Date().toISOString();

  const { error } = await db.from('chat_messages').insert({
    id: newId('msg'),
    conversation_id: conversationId,
    role: m.role,
    content: m.content.slice(0, 50_000),
    meta: m.meta?.slice(0, 200) ?? null,
    steps: m.steps && m.steps.length > 0 ? m.steps : null,
    citations: m.citations && m.citations.length > 0 ? m.citations : null,
    approval: m.approval ?? null,
    reasoning: m.reasoning?.slice(0, 50_000) || null,
    model: m.model?.slice(0, 100) ?? null,
    created_at: now,
  });
  if (error) throw new Error(error.message);

  await db.from('conversations').update({ updated_at: now }).eq('id', conversationId);
}
