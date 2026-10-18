import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { store } from '@/lib/store';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function getAudioUrlIfPresent(noteId: string): string | undefined {
  const audioDir = path.join(process.cwd(), 'public', 'audio');
  if (
    fs.existsSync(path.join(audioDir, `${noteId}.webm`)) ||
    fs.existsSync(path.join(audioDir, `${noteId}.wav`))
  ) {
    return `/api/audio/${noteId}`;
  }
  return undefined;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  const { noteId } = await context.params;

  // 1. Try Supabase with user isolation
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const supabase = createAdminClient();
    let query = supabase.from('notes').select('*').eq('id', noteId);

    // If authenticated, ensure the note belongs to this user
    if (userId) {
      query = query.eq('user_id', userId);
    }

    const { data: dbNote, error } = await query.single();

    if (!error && dbNote) {
      const audioUrl = getAudioUrlIfPresent(noteId);
      return NextResponse.json({
        note: {
          ...dbNote,
          audio_url: audioUrl || dbNote.audio_url,
        },
      });
    }
  } catch (err) {
    console.warn('Supabase note by id error:', err);
  }

  // 2. Try memory store
  const note = store.getNote(noteId);
  if (note) {
    const audioUrl = getAudioUrlIfPresent(noteId);
    return NextResponse.json({
      note: {
        ...note,
        audio_url: audioUrl,
      },
    });
  }

  return NextResponse.json({ error: 'Note not found' }, { status: 404 });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  try {
    const { noteId } = await context.params;
    const body = await req.json();

    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const updates = {
      title: body.title,
      folder: body.folder,
      tags: body.tags,
      summary: body.summary,
    };

    // Update in Supabase
    try {
      const supabase = createAdminClient();
      let query = supabase.from('notes').update(updates).eq('id', noteId);
      if (userId) {
        query = query.eq('user_id', userId);
      }
      await query;
    } catch (dbErr) {
      console.warn('Supabase note patch warning:', dbErr);
    }

    const updated = store.updateNoteMetadata(noteId, updates);
    return NextResponse.json({ note: updated || { id: noteId, ...updates } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
