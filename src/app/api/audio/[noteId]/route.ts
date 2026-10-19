import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  const { noteId } = await context.params;

  try {
    const supabase = createAdminClient();

    // 1. Download directly from Supabase Storage bucket 'sada' (checking .webm then .wav)
    let blob: Blob | null = null;
    let contentType = 'audio/webm';

    const webmRes = await supabase.storage.from('sada').download(`audio/${noteId}.webm`);
    if (!webmRes.error && webmRes.data) {
      blob = webmRes.data;
      contentType = 'audio/webm';
    } else {
      const wavRes = await supabase.storage.from('sada').download(`audio/${noteId}.wav`);
      if (!wavRes.error && wavRes.data) {
        blob = wavRes.data;
        contentType = 'audio/wav';
      }
    }

    if (!blob) {
      return NextResponse.json({ error: 'Audio file not found in Supabase Storage' }, { status: 404 });
    }

    const buffer = Buffer.from(await blob.arrayBuffer());
    const fileSize = buffer.length;
    const range = req.headers.get('range');

    // Handle audio scrubber byte-range requests (HTTP 206 Partial Content)
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const chunk = buffer.subarray(start, end + 1);

      return new Response(chunk, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize.toString(),
          'Content-Type': contentType,
        },
      });
    }

    return new Response(buffer, {
      status: 200,
      headers: {
        'Content-Length': fileSize.toString(),
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Storage streaming error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
