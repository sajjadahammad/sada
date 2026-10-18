import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  const { noteId } = await context.params;
  const audioDir = path.join(process.cwd(), 'public', 'audio');

  const webmPath = path.join(audioDir, `${noteId}.webm`);
  const wavPath = path.join(audioDir, `${noteId}.wav`);

  let targetPath = '';
  let contentType = 'audio/webm';

  if (fs.existsSync(webmPath)) {
    targetPath = webmPath;
    contentType = 'audio/webm';
  } else if (fs.existsSync(wavPath)) {
    targetPath = wavPath;
    contentType = 'audio/wav';
  }

  if (!targetPath) {
    return NextResponse.json({ error: 'Audio file not found' }, { status: 404 });
  }

  const stat = fs.statSync(targetPath);
  const fileSize = stat.size;
  const range = req.headers.get('range');

  if (range) {
    const parts = range.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunksize = end - start + 1;
    const fileStream = fs.createReadStream(targetPath, { start, end });

    // Web-compatible readable stream
    const readable = new ReadableStream({
      start(controller) {
        fileStream.on('data', (chunk) => controller.enqueue(chunk));
        fileStream.on('end', () => controller.close());
        fileStream.on('error', (err) => controller.error(err));
      },
    });

    return new Response(readable, {
      status: 206,
      headers: {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize.toString(),
        'Content-Type': contentType,
      },
    });
  }

  const fileBuffer = fs.readFileSync(targetPath);
  return new Response(fileBuffer, {
    status: 200,
    headers: {
      'Content-Length': fileSize.toString(),
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
    },
  });
}
