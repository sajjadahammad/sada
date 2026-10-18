import { NextRequest, NextResponse } from 'next/server';
import { store } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return NextResponse.json({ tasks: store.getTasks() });
}

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    if (Array.isArray(data.tasks)) {
      const created = data.tasks.map((item: { title: string; due_date?: string; source_note_id?: string; source_excerpt?: string }) =>
        store.addTask({
          title: item.title,
          status: 'pending',
          due_date: item.due_date,
          source_note_id: item.source_note_id,
          source_excerpt: item.source_excerpt,
        })
      );
      return NextResponse.json({ tasks: created });
    }

    if (!data.title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }
    const task = store.addTask({
      title: data.title,
      status: data.status || 'pending',
      due_date: data.due_date,
      source_note_id: data.source_note_id,
      source_excerpt: data.source_excerpt,
    });
    return NextResponse.json({ task });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, ...updates } = await req.json();
    if (!id) {
      return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
    }
    const updated = store.updateTask(id, updates);
    if (!updated) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }
    return NextResponse.json({ task: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
