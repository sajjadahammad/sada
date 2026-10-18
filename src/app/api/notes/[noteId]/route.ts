import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';
import { mockSegments } from '@/mocks/segments';
import { mockNotes } from '@/mocks/notes';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ noteId: string }> }
) {
  const { noteId } = await context.params;
  const note = store.getNote(noteId);

  if (note) {
    return NextResponse.json({ note });
  }

  // Check mock notes if not in memory store
  const mock = mockNotes.find((n) => n.id === noteId);
  if (mock) {
    return NextResponse.json({
      note: {
        id: mock.id,
        title: mock.title,
        detected_language: mock.lang === 'Arabic (Gulf)' ? 'ar' : 'en',
        duration_seconds: 272,
        created_at: new Date().toISOString(),
        folder: mock.folder,
        tags: ['website', 'urgent'],
        text: mockSegments.map((s) => s.text).join(' '),
        segments: mockSegments.map((s, idx) => ({
          id: `seg_${idx}`,
          start: idx * 30,
          end: (idx + 1) * 30,
          text: s.text,
        })),
        summary:
          'Al Noor wants the hero section reworked and the logo made clearer on the dark background, with the new version sent before Thursday. Pricing should move to three tiers: Basic, Studio and Agency. Invoice to be emailed once the homepage is finished.',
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

    const updated = store.updateNoteMetadata(noteId, {
      title: body.title,
      folder: body.folder,
      tags: body.tags,
      summary: body.summary,
    });

    if (!updated) {
      return NextResponse.json({ error: 'Note not found' }, { status: 404 });
    }

    return NextResponse.json({ note: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Update failed';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
