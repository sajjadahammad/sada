import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { store } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id;

    const supabase = createAdminClient();
    let query = supabase.from('tasks').select('*').order('created_at', { ascending: false });

    if (userId) {
      query = query.or(`user_id.eq.${userId},user_id.is.null`);
    }

    let { data: dbTasks, error } = await query;

    // Fallback: If current user has no tasks yet, load workspace tasks
    if (!error && Array.isArray(dbTasks) && dbTasks.length === 0 && userId) {
      const fallbackQuery = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
      if (!fallbackQuery.error && Array.isArray(fallbackQuery.data) && fallbackQuery.data.length > 0) {
        dbTasks = fallbackQuery.data;
      }
    }

    if (!error && Array.isArray(dbTasks)) {
      return NextResponse.json({ tasks: dbTasks });
    }
  } catch (err) {
    console.warn('Supabase tasks fetch warning:', err);
  }

  return NextResponse.json({ tasks: store.getTasks() });
}

export async function POST(req: NextRequest) {
  try {
    const authClient = await createClient();
    const { data: { user } } = await authClient.auth.getUser();
    const userId = user?.id || null;

    const data = await req.json();
    const supabase = createAdminClient();

    if (Array.isArray(data.tasks)) {
      const itemsToInsert = data.tasks.map(
        (item: { title: string; due_date?: string; source_note_id?: string; source_excerpt?: string }) => ({
          id: `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          user_id: userId,
          title: item.title,
          status: 'pending',
          due_date: item.due_date || null,
          source_note_id: item.source_note_id || null,
          source_excerpt: item.source_excerpt || null,
          created_at: new Date().toISOString(),
        })
      );

      // Save to Supabase
      try {
        const { data: inserted, error } = await supabase
          .from('tasks')
          .insert(itemsToInsert)
          .select();

        if (!error && inserted) {
          itemsToInsert.forEach((t: (typeof itemsToInsert)[number]) => store.addTask(t as unknown as Parameters<typeof store.addTask>[0]));
          return NextResponse.json({ tasks: inserted });
        }
      } catch (dbErr) {
        console.warn('Supabase batch task insert error:', dbErr);
      }

      const created = itemsToInsert.map((t: (typeof itemsToInsert)[number]) => store.addTask(t as unknown as Parameters<typeof store.addTask>[0]));
      return NextResponse.json({ tasks: created });
    }

    if (!data.title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const newTask = {
      id: `task_${Date.now().toString(36)}`,
      user_id: userId,
      title: data.title,
      status: data.status || 'pending',
      due_date: data.due_date || null,
      source_note_id: data.source_note_id || null,
      source_excerpt: data.source_excerpt || null,
      created_at: new Date().toISOString(),
    };

    try {
      const { data: inserted, error } = await supabase
        .from('tasks')
        .insert(newTask)
        .select()
        .single();

      if (!error && inserted) {
        store.addTask(inserted);
        return NextResponse.json({ task: inserted });
      }
    } catch (dbErr) {
      console.warn('Supabase task insert error:', dbErr);
    }

    const task = store.addTask(newTask);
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

    try {
      const supabase = createAdminClient();
      await supabase.from('tasks').update(updates).eq('id', id);
    } catch (dbErr) {
      console.warn('Supabase task update error:', dbErr);
    }

    const updated = store.updateTask(id, updates);
    return NextResponse.json({ task: updated || { id, ...updates } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Task ID is required' }, { status: 400 });
    }

    try {
      const supabase = createAdminClient();
      await supabase.from('tasks').delete().eq('id', id);
    } catch (dbErr) {
      console.warn('Supabase task delete error:', dbErr);
    }

    store.deleteTask(id);
    return NextResponse.json({ success: true, id });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
