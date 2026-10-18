import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const supabase = createAdminClient();
    let query = supabase.from('conversations').select('*').order('updated_at', { ascending: false });

    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data: conversations, error } = await query;

    if (!error && Array.isArray(conversations)) {
      return NextResponse.json({ conversations });
    }
  } catch (err) {
    console.warn('Failed to fetch conversations:', err);
  }

  return NextResponse.json({ conversations: [] });
}

export async function POST(req: NextRequest) {
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id || null;

    const body = await req.json().catch(() => ({}));
    const id = body.id || `convo_${Date.now().toString(36)}`;
    const title = body.title || 'New conversation';

    const newConvo = {
      id,
      user_id: userId,
      title,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    const supabase = createAdminClient();
    const { data: inserted, error } = await supabase
      .from('conversations')
      .insert(newConvo)
      .select()
      .single();

    if (!error && inserted) {
      return NextResponse.json({ conversation: inserted });
    }

    return NextResponse.json({ conversation: newConvo });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
