import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { getNote } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type Ctx = { params: Promise<{ noteId: string }> };

export async function GET(_req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { noteId } = await context.params;
  if (!isSafeId(noteId)) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

  try {
    const note = await getNote(userId, noteId);
    if (!note) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    return NextResponse.json({ note: { ...note, audio_url: `/api/audio/${note.id}` } });
  } catch (err) {
    console.error('Note fetch error:', err);
    return NextResponse.json({ error: 'Could not load the note' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const { noteId } = await context.params;
    if (!isSafeId(noteId)) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    const body = await req.json().catch(() => null);
    const updates: Record<string, unknown> = {};
    if (typeof body?.title === 'string' && body.title.trim()) updates.title = body.title.trim().slice(0, 200);
    if (typeof body?.folder === 'string' && body.folder.trim()) updates.folder = body.folder.trim().slice(0, 100);
    if (Array.isArray(body?.tags)) {
      updates.tags = body.tags.filter((t: unknown) => typeof t === 'string').slice(0, 20);
    }
    if (typeof body?.summary === 'string') updates.summary = body.summary.slice(0, 1000);
    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });
    }

    const { data, error } = await createAdminClient()
      .from('notes')
      .update(updates)
      .eq('id', noteId)
      .eq('user_id', userId)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    return NextResponse.json({ note: data });
  } catch (err: unknown) {
    console.error('Note update error:', err);
    return NextResponse.json({ error: 'Update failed' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, context: Ctx) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const { noteId } = await context.params;
    if (!isSafeId(noteId)) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    const db = createAdminClient();

    // Ownership first: nothing is touched unless the note belongs to the caller.
    const { data: owned } = await db.from('notes').select('id').eq('id', noteId).eq('user_id', userId).maybeSingle();
    if (!owned) return NextResponse.json({ error: 'Note not found' }, { status: 404 });

    await db.from('tasks').delete().eq('source_note_id', noteId).eq('user_id', userId);

    const { error } = await db.from('notes').delete().eq('id', noteId).eq('user_id', userId);
    if (error) throw new Error(error.message);

    // Best effort: the note is already gone, an orphaned file is harmless.
    const exts = ['webm', 'wav', 'mp3', 'm4a'];
    await db.storage
      .from('sada')
      .remove(exts.flatMap((ext) => [`audio/${userId}/${noteId}.${ext}`, `audio/${noteId}.${ext}`]));

    return NextResponse.json({ success: true, id: noteId });
  } catch (err: unknown) {
    console.error('Note delete error:', err);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}
