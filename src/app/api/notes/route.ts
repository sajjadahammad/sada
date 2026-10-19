import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { listNotes, newId } from '@/lib/workspace';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    return NextResponse.json({ notes: await listNotes(userId) });
  } catch (err) {
    logError('notes-fetch', err);
    return NextResponse.json({ error: 'Could not load notes' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const data = await req.json().catch(() => null);
    if (!data || typeof data !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
    }

    const noteId = data.id === undefined ? newId('note') : data.id;
    if (!isSafeId(noteId)) {
      return NextResponse.json({ error: 'Invalid note id' }, { status: 400 });
    }

    const db = createAdminClient();

    // The id may come from the client (audio is uploaded under it first); never overwrite someone else's note.
    const { data: existing } = await db.from('notes').select('user_id').eq('id', noteId).maybeSingle();
    if (existing && existing.user_id !== userId) {
      return NextResponse.json({ error: 'Note id already in use' }, { status: 409 });
    }

    const str = (v: unknown, fallback: string, max: number) => (typeof v === 'string' && v ? v.slice(0, max) : fallback);
    const notePayload = {
      id: noteId,
      user_id: userId,
      title: str(data.title, 'تسجيل صوتي جديد', 200),
      detected_language: str(data.detected_language, 'ar', 20),
      duration_seconds: Number.isFinite(data.duration_seconds) ? Math.max(0, Math.round(data.duration_seconds)) : 0,
      folder: str(data.folder, 'تسجيلات حديثة', 100),
      tags: Array.isArray(data.tags) ? data.tags.filter((t: unknown) => typeof t === 'string').slice(0, 20) : ['voice-note'],
      text: str(data.text, '', 200_000),
      segments: Array.isArray(data.segments) ? data.segments : [],
      summary: typeof data.summary === 'string' ? data.summary.slice(0, 1000) : null,
    };

    const { data: saved, error } = await db.from('notes').upsert(notePayload).select().single();
    if (error) throw new Error(error.message);
    return NextResponse.json({ note: saved });
  } catch (err: unknown) {
    logError('note-save', err);
    return NextResponse.json({ error: 'Could not save the note' }, { status: 500 });
  }
}
