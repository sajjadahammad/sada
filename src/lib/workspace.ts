import { createAdminClient } from '@/lib/supabase/admin';

// Shared data layer for the agent tools and the MCP server. Every query is scoped to `userId`
// (the admin client bypasses RLS) and throws on database errors so callers can't report false success.

export interface NoteRow {
  id: string;
  title: string;
  detected_language: string | null;
  duration_seconds: number | null;
  folder: string | null;
  tags: string[] | null;
  text: string | null;
  segments: unknown;
  summary: string | null;
  created_at: string | null;
}

export interface TaskRow {
  id: string;
  title: string;
  status: string;
  due_date: string | null;
  source_note_id: string | null;
  source_excerpt: string | null;
  created_at: string | null;
}

export interface NewTask {
  title: string;
  due_date?: string;
  source_note_id?: string;
  source_excerpt?: string;
}

export const TASK_STATUSES = ['pending', 'in_progress', 'completed'] as const;
const NOTE_COLUMNS = 'id, title, detected_language, duration_seconds, folder, tags, text, segments, summary, created_at';

// Characters with meaning inside a PostgREST filter string.
const filterSafe = (s: string) => s.replace(/[,()%*\\"{}]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 100);

export const newId = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;

export async function searchNotes(userId: string, query: string, limit = 10) {
  const db = createAdminClient();
  const term = filterSafe(query || '');

  let q = db.from('notes').select(NOTE_COLUMNS).eq('user_id', userId).order('created_at', { ascending: false });
  if (term) {
    const filters = [`title.ilike.%${term}%`, `text.ilike.%${term}%`, `folder.ilike.%${term}%`];
    if (!/\s/.test(term)) filters.push(`tags.cs.{${term}}`);
    q = q.or(filters.join(','));
  }
  const { data, error } = await q.limit(limit);
  if (error) throw new Error(error.message);
  const matches = (data ?? []) as NoteRow[];
  if (matches.length > 0) return { matches, total: matches.length, recent: [] as NoteRow[] };

  // No hit: hand back the most recent notes so the agent can say what actually exists.
  const [{ count }, recent] = await Promise.all([
    db.from('notes').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    db.from('notes').select(NOTE_COLUMNS).eq('user_id', userId).order('created_at', { ascending: false }).limit(limit),
  ]);
  return { matches: [], total: count ?? 0, recent: (recent.data ?? []) as NoteRow[] };
}

export async function getNote(userId: string, id: string): Promise<NoteRow | null> {
  const { data, error } = await createAdminClient()
    .from('notes')
    .select(NOTE_COLUMNS)
    .eq('id', id)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as NoteRow | null) ?? null;
}

export async function listNotes(userId: string): Promise<NoteRow[]> {
  const { data, error } = await createAdminClient()
    .from('notes')
    .select(NOTE_COLUMNS)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as NoteRow[];
}

export async function listTasks(userId: string, status?: string): Promise<TaskRow[]> {
  let q = createAdminClient().from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false });
  if (status && status !== 'all') q = q.eq('status', status);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as TaskRow[];
}

export async function insertTasks(userId: string, tasks: NewTask[]): Promise<TaskRow[]> {
  if (tasks.length === 0) return [];
  const db = createAdminClient();

  // The model can hallucinate note ids; a dangling source_note_id would violate the FK.
  const wanted = [...new Set(tasks.map((t) => t.source_note_id).filter((x): x is string => !!x))];
  let known = new Set<string>();
  if (wanted.length > 0) {
    const { data } = await db.from('notes').select('id').eq('user_id', userId).in('id', wanted);
    known = new Set((data ?? []).map((n: { id: string }) => n.id));
  }

  const rows = tasks.map((t) => ({
    id: newId('task'),
    user_id: userId,
    title: t.title.trim().slice(0, 500),
    status: 'pending',
    due_date: t.due_date?.trim().slice(0, 100) || null,
    source_note_id: t.source_note_id && known.has(t.source_note_id) ? t.source_note_id : null,
    source_excerpt: t.source_excerpt?.trim().slice(0, 1000) || null,
  }));

  const { data, error } = await db.from('tasks').insert(rows).select();
  if (error) throw new Error(error.message);
  return (data ?? []) as TaskRow[];
}

export async function saveSummary(userId: string, noteId: string, summary: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from('notes')
    .update({ summary: summary.trim().slice(0, 1000) })
    .eq('id', noteId)
    .eq('user_id', userId)
    .select('id');
  if (error) throw new Error(error.message);
  return (data?.length ?? 0) > 0;
}

/** Notes (owned by the user) matching the given ids, for citation chips. */
export async function notesByIds(userId: string, ids: string[]): Promise<Array<{ noteId: string; title: string }>> {
  if (ids.length === 0) return [];
  const { data } = await createAdminClient().from('notes').select('id, title').eq('user_id', userId).in('id', ids);
  return (data ?? []).map((n: { id: string; title: string }) => ({ noteId: n.id, title: n.title }));
}
