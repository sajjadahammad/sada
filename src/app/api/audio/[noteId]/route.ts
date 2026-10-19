import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const EXTENSIONS: Array<{ ext: string; type: string }> = [
  { ext: 'webm', type: 'audio/webm' },
  { ext: 'wav', type: 'audio/wav' },
];

export async function GET(req: NextRequest, context: { params: Promise<{ noteId: string }> }) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  const { noteId } = await context.params;
  const notFound = () => NextResponse.json({ error: 'Audio not found' }, { status: 404 });
  if (!isSafeId(noteId)) return notFound();

  try {
    const supabase = createAdminClient();

    // Only the owner of the note may stream its audio.
    const { data: note } = await supabase.from('notes').select('id').eq('id', noteId).eq('user_id', userId).maybeSingle();
    if (!note) return notFound();

    // Per-user path first, then the legacy flat path from before uploads were namespaced.
    let blob: Blob | null = null;
    let contentType = 'audio/webm';
    for (const dir of [`audio/${userId}`, 'audio']) {
      for (const { ext, type } of EXTENSIONS) {
        const res = await supabase.storage.from('sada').download(`${dir}/${noteId}.${ext}`);
        if (!res.error && res.data) {
          blob = res.data;
          contentType = type;
          break;
        }
      }
      if (blob) break;
    }
    if (!blob) return notFound();

    const buffer = Buffer.from(await blob.arrayBuffer());
    const fileSize = buffer.length;
    const headers = { 'Content-Type': contentType, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=0' };

    // Byte-range support for the audio scrubber (HTTP 206).
    const range = req.headers.get('range');
    const match = range ? /^bytes=(\d*)-(\d*)$/.exec(range.trim()) : null;
    if (match && (match[1] || match[2])) {
      let start: number;
      let end: number;
      if (match[1]) {
        start = parseInt(match[1], 10);
        end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;
      } else {
        // suffix range: the last N bytes
        start = Math.max(fileSize - parseInt(match[2], 10), 0);
        end = fileSize - 1;
      }
      if (start >= fileSize || start > end) {
        return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${fileSize}` } });
      }
      return new Response(buffer.subarray(start, end + 1), {
        status: 206,
        headers: {
          ...headers,
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Content-Length': String(end - start + 1),
        },
      });
    }

    return new Response(buffer, { status: 200, headers: { ...headers, 'Content-Length': String(fileSize) } });
  } catch (err) {
    logError('audio-stream', err);
    return NextResponse.json({ error: 'Storage streaming error' }, { status: 500 });
  }
}
