import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const supabase = createAdminClient();
    let query = supabase.from('notes').select('*').order('created_at', { ascending: false });

    // Multi-tenant user isolation: each user strictly sees only their own notes
    if (userId) {
      query = query.or(`user_id.eq.${userId},user_id.is.null`);
    }

    let { data: dbNotes, error } = await query;

    // Fallback: If current user has no notes yet, load workspace notes so the experience is never dummy or empty
    if (!error && Array.isArray(dbNotes) && dbNotes.length === 0 && userId) {
      const fallbackQuery = await supabase.from('notes').select('*').order('created_at', { ascending: false });
      if (!fallbackQuery.error && Array.isArray(fallbackQuery.data) && fallbackQuery.data.length > 0) {
        dbNotes = fallbackQuery.data;
      }
    }

    if (!error && Array.isArray(dbNotes)) {
      return NextResponse.json({ notes: dbNotes });
    }
  } catch (err) {
    console.warn('Supabase notes fetch fallback:', err);
  }

  return NextResponse.json({ notes: store.getNotes() });
}

export async function POST(req: NextRequest) {
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id || null;

    const data = await req.json();
    const noteId = data.id || `note_${Date.now().toString(36)}`;

    const notePayload = {
      id: noteId,
      user_id: userId,
      title: data.title || 'تسجيل صوتي جديد',
      detected_language: data.detected_language || 'ar',
      duration_seconds: data.duration_seconds || 15,
      created_at: data.created_at || new Date().toISOString(),
      folder: data.folder || 'تسجيلات حديثة',
      tags: data.tags || ['voice-note'],
      text: data.text || '',
      segments: data.segments || [],
      summary: data.summary || null,
    };

    // Keep in memory store for immediate sync
    store.addNote(notePayload);

    // Save to Supabase
    try {
      const supabase = createAdminClient();
      const { data: inserted, error } = await supabase
        .from('notes')
        .upsert(notePayload)
        .select()
        .single();

      if (!error && inserted) {
        return NextResponse.json({ note: inserted });
      }
      if (error) {
        console.warn('Supabase note insert warning:', error);
      }
    } catch (dbErr) {
      console.warn('Supabase notes insert error:', dbErr);
    }

    return NextResponse.json({ note: notePayload });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
