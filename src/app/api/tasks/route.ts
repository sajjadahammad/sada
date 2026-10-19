import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { getUserId, isSafeId, unauthorized } from '@/lib/auth';
import { insertTasks, listTasks, NewTask, TASK_STATUSES } from '@/lib/workspace';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const asNewTask = (v: unknown): NewTask | null => {
  const t = v as Partial<NewTask> | null;
  if (typeof t?.title !== 'string' || !t.title.trim()) return null;
  const opt = (x: unknown) => (typeof x === 'string' && x ? x : undefined);
  return {
    title: t.title,
    due_date: opt(t.due_date),
    source_note_id: opt(t.source_note_id),
    source_excerpt: opt(t.source_excerpt),
  };
};

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    return NextResponse.json({ tasks: await listTasks(userId) });
  } catch (err) {
    console.error('Tasks fetch error:', err);
    return NextResponse.json({ error: 'Could not load tasks' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const data = await req.json().catch(() => null);

    if (Array.isArray(data?.tasks)) {
      const items = data.tasks.slice(0, 50).map(asNewTask).filter((t: NewTask | null): t is NewTask => !!t);
      return NextResponse.json({ tasks: await insertTasks(userId, items) });
    }

    const item = asNewTask(data);
    if (!item) return NextResponse.json({ error: 'Title is required' }, { status: 400 });

    const [task] = await insertTasks(userId, [item]);
    if (data.status && data.status !== 'pending' && (TASK_STATUSES as readonly string[]).includes(data.status)) {
      await createAdminClient().from('tasks').update({ status: data.status }).eq('id', task.id).eq('user_id', userId);
      task.status = data.status;
    }
    return NextResponse.json({ task });
  } catch (err: unknown) {
    console.error('Task create error:', err);
    return NextResponse.json({ error: 'Could not create the task' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const body = await req.json().catch(() => null);
    if (!isSafeId(body?.id)) return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });

    const updates: Record<string, unknown> = {};
    if (typeof body.title === 'string' && body.title.trim()) updates.title = body.title.trim().slice(0, 500);
    if (typeof body.status === 'string' && (TASK_STATUSES as readonly string[]).includes(body.status)) {
      updates.status = body.status;
    }
    if (body.due_date === null || typeof body.due_date === 'string') {
      updates.due_date = body.due_date ? body.due_date.slice(0, 100) : null;
    }
    if (Object.keys(updates).length === 0) return NextResponse.json({ error: 'Nothing to update' }, { status: 400 });

    const { data, error } = await createAdminClient()
      .from('tasks')
      .update(updates)
      .eq('id', body.id)
      .eq('user_id', userId)
      .select()
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    return NextResponse.json({ task: data });
  } catch (err: unknown) {
    console.error('Task update error:', err);
    return NextResponse.json({ error: 'Could not update the task' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const id = new URL(req.url).searchParams.get('id');
    if (!isSafeId(id)) return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });

    const { data, error } = await createAdminClient()
      .from('tasks')
      .delete()
      .eq('id', id)
      .eq('user_id', userId)
      .select('id');
    if (error) throw new Error(error.message);
    if (!data || data.length === 0) return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    return NextResponse.json({ success: true, id });
  } catch (err: unknown) {
    console.error('Task delete error:', err);
    return NextResponse.json({ error: 'Could not delete the task' }, { status: 500 });
  }
}
