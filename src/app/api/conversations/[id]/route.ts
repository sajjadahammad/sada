import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const supabase = createAdminClient();

    // Fetch conversation
    let convoQuery = supabase.from('conversations').select('*').eq('id', id);
    if (userId) {
      convoQuery = convoQuery.eq('user_id', userId);
    }
    const { data: conversation } = await convoQuery.single();

    // Fetch messages
    const { data: messages, error } = await supabase
      .from('chat_messages')
      .select('*')
      .eq('conversation_id', id)
      .order('created_at', { ascending: true });

    return NextResponse.json({
      conversation: conversation || { id, title: 'Conversation' },
      messages: error || !messages ? [] : messages,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  try {
    const body = await req.json();
    const { role, content, meta, steps, citations, approval, messageId } = body;

    if (!role || !content) {
      return NextResponse.json({ error: 'Role and content are required' }, { status: 400 });
    }

    const supabase = createAdminClient();

    // Ensure parent conversation row exists in DB before inserting message
    const { data: existingConvo } = await supabase
      .from('conversations')
      .select('id')
      .eq('id', id)
      .maybeSingle();

    if (!existingConvo) {
      const authClient = await createClient();
      const { data: { user } } = await authClient.auth.getUser();
      await supabase.from('conversations').upsert({
        id,
        user_id: user?.id || null,
        title: role === 'user' ? content.trim().slice(0, 45) : 'Conversation',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }

    const newMsg = {
      id: messageId || `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      conversation_id: id,
      role,
      content,
      meta: meta || null,
      steps: steps || null,
      citations: citations || null,
      approval: approval || null,
      created_at: new Date().toISOString(),
    };

    const { data: inserted, error } = await supabase
      .from('chat_messages')
      .insert(newMsg)
      .select()
      .single();

    if (error) {
      console.warn('Error inserting chat message to Supabase:', error);
    }

    // Update conversation timestamp and title if it's the first user message
    try {
      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };
      if (role === 'user') {
        const titleSnippet = content.trim().slice(0, 45);
        if (titleSnippet) {
          updateData.title = titleSnippet;
        }
      }
      await supabase.from('conversations').update(updateData).eq('id', id);
    } catch {
      // ignore
    }

    return NextResponse.json({ message: inserted || newMsg });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  try {
    const supabase = createAdminClient();
    await supabase.from('conversations').delete().eq('id', id);
    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
