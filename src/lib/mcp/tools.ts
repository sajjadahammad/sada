import { createAdminClient } from '@/lib/supabase/admin';
import { store } from '@/lib/store';
import {
  SearchNotesInput,
  SearchNotesOutput,
  ReadTranscriptInput,
  ReadTranscriptOutput,
  ListTasksInput,
  ListTasksOutput,
  CreateTasksInput,
  CreateTasksOutput,
  SaveSummaryInput,
  SaveSummaryOutput,
} from './schemas';

export async function executeSearchNotes(
  args: SearchNotesInput,
  userId?: string | null
): Promise<SearchNotesOutput> {
  const supabase = createAdminClient();
  const query = (args.query || '').trim().toLowerCase();

  try {
    let q = supabase.from('notes').select('id, title, text, folder, tags, created_at, duration_seconds');
    if (userId) {
      q = q.or(`user_id.eq.${userId},user_id.is.null`);
    }
    const { data: dbNotes } = await q;

    if (dbNotes && dbNotes.length > 0) {
      const matches = query
        ? dbNotes.filter(
            (n) =>
              n.title?.toLowerCase().includes(query) ||
              n.text?.toLowerCase().includes(query) ||
              n.folder?.toLowerCase().includes(query) ||
              (Array.isArray(n.tags) && n.tags.some((t: string) => t.toLowerCase().includes(query)))
          )
        : dbNotes;

      return {
        count: matches.length,
        query,
        results: matches.slice(0, 10).map((n) => ({
          id: n.id,
          title: n.title,
          preview: n.text ? n.text.slice(0, 200) + '…' : '',
          folder: n.folder,
          tags: n.tags,
          created_at: n.created_at,
        })),
      };
    }
  } catch {
    // fallback to store
  }

  const localNotes = store.searchNotes(query);
  return {
    count: localNotes.length,
    query,
    results: localNotes.slice(0, 10).map((n) => ({
      id: n.id,
      title: n.title,
      preview: n.text ? n.text.slice(0, 200) + '…' : '',
      folder: n.folder,
      tags: n.tags,
      created_at: n.created_at,
    })),
  };
}

export async function executeReadTranscript(
  args: ReadTranscriptInput
): Promise<ReadTranscriptOutput> {
  const supabase = createAdminClient();
  const noteId = (args.noteId || '').trim();

  try {
    const { data: note } = await supabase
      .from('notes')
      .select('*')
      .eq('id', noteId)
      .maybeSingle();

    if (note) {
      return {
        id: note.id,
        title: note.title,
        language: note.detected_language,
        duration_seconds: note.duration_seconds,
        full_transcript: note.text || '',
        segments: note.segments,
        summary: note.summary,
      };
    }
  } catch {
    // fallback
  }

  const local = store.getNote(noteId);
  if (local) {
    return {
      id: local.id,
      title: local.title,
      language: local.detected_language,
      duration_seconds: local.duration_seconds,
      full_transcript: local.text || '',
      segments: local.segments,
      summary: local.summary,
    };
  }

  return {
    id: noteId,
    title: 'Note not found',
    full_transcript: '',
    error: `Note not found for ID: ${noteId}`,
  };
}

export async function executeListTasks(
  args: ListTasksInput,
  userId?: string | null
): Promise<ListTasksOutput> {
  const supabase = createAdminClient();
  const status = args.status || 'all';

  try {
    let q = supabase.from('tasks').select('*').order('created_at', { ascending: false });
    if (userId) {
      q = q.or(`user_id.eq.${userId},user_id.is.null`);
    }
    if (status && status !== 'all') {
      q = q.eq('status', status);
    }
    const { data: tasks } = await q;
    if (tasks) {
      return { count: tasks.length, tasks };
    }
  } catch {
    // fallback
  }

  const local = store.getTasks(status === 'all' ? undefined : status);
  return { count: local.length, tasks: local };
}

export async function executeCreateTasks(
  args: CreateTasksInput,
  userId?: string | null
): Promise<CreateTasksOutput> {
  const supabase = createAdminClient();
  const tasks = args.tasks || [];

  const itemsToInsert = tasks.map((t) => ({
    id: `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    user_id: userId || null,
    title: t.title,
    status: 'pending',
    due_date: t.due_date || null,
    source_note_id: t.source_note_id || null,
    source_excerpt: t.source_excerpt || null,
    created_at: new Date().toISOString(),
  }));

  try {
    const { data: inserted, error } = await supabase
      .from('tasks')
      .insert(itemsToInsert)
      .select();

    if (!error && inserted) {
      return { created_count: inserted.length, tasks: inserted };
    }
  } catch {
    // fallback
  }

  const localCreated = itemsToInsert.map((t) =>
    store.addTask(t as unknown as Parameters<typeof store.addTask>[0])
  );
  return { created_count: localCreated.length, tasks: localCreated };
}

export async function executeSaveSummary(
  args: SaveSummaryInput
): Promise<SaveSummaryOutput> {
  const supabase = createAdminClient();
  const noteId = (args.noteId || '').trim();
  const summary = (args.summary || '').trim();

  try {
    await supabase.from('notes').update({ summary }).eq('id', noteId);
    return { success: true, noteId, summary };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Failed to save summary';
    return { success: false, noteId, summary, error: msg };
  }
}
