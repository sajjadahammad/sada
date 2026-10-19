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

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  try {
    const { noteId } = await context.params;

    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const supabase = createAdminClient();

    // 1. Delete associated tasks
    try {
      await supabase.from('tasks').delete().eq('source_note_id', noteId);
    } catch (e) {
      console.warn('Delete note tasks error:', e);
    }

    // 2. Delete audio from Supabase Storage
    try {
      await supabase.storage.from('sada').remove([
        `notes/${noteId}.webm`,
        `notes/${noteId}.wav`,
        `notes/${noteId}.m4a`,
        `notes/${noteId}.mp3`,
      ]);
    } catch (e) {
      console.warn('Delete note storage error:', e);
    }

    // 3. Check ownership and delete note record
    const { data: noteRecord } = await supabase
      .from('notes')
      .select('id, user_id')
      .eq('id', noteId)
      .maybeSingle();

    if (noteRecord && noteRecord.user_id && userId && noteRecord.user_id !== userId) {
      return NextResponse.json({ error: 'Unauthorized to delete this note' }, { status: 403 });
    }

    const { error } = await supabase.from('notes').delete().eq('id', noteId);
    if (error) {
      console.warn('Supabase delete note error:', error);
    }

    // 4. Delete local audio file if present
    try {
      const audioDir = path.join(process.cwd(), 'public', 'audio');
      for (const ext of ['webm', 'wav', 'mp3', 'm4a']) {
        const filePath = path.join(audioDir, `${noteId}.${ext}`);
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    } catch (audioErr) {
      console.warn('Local audio cleanup error:', audioErr);
    }

    // 5. Delete from memory store safely
    try {
      if (typeof store.deleteNote === 'function') {
        store.deleteNote(noteId);
      }
    } catch (storeErr) {
      console.warn('Memory store deleteNote error:', storeErr);
    }

    return NextResponse.json({ success: true, id: noteId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Delete failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
