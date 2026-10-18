import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ notes: store.getNotes() });
}

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    const newNote = store.addNote({
      id: `note_${Date.now().toString(36)}`,
      title: data.title || 'تسجيل صوتي جديد',
      detected_language: data.detected_language || 'ar',
      duration_seconds: data.duration_seconds || 15,
      created_at: new Date().toISOString(),
      folder: data.folder || 'عام',
      tags: data.tags || ['voice-note'],
      text: data.text || '',
      segments: data.segments || [],
      summary: data.summary,
    });
    return NextResponse.json({ note: newNote });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
