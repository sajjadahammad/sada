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

// ---------------------------------------------------------------------------
// Folders. A note belongs to a folder through notes.folder (text); the folders table only exists so a
// folder can be created empty. The list shown to the user is the union of both.
// ---------------------------------------------------------------------------

export const DEFAULT_FOLDER = 'General';
export const FOLDERS_TABLE_MISSING = 'The folders table is missing. Re-run supabase/schema.sql in the Supabase SQL editor.';

export interface FolderRow {
  name: string;
  count: number;
}

export class FolderError extends Error {
  constructor(message: string, public status: 400 | 404 | 409 | 503) {
    super(message);
  }
}

/** Trim, collapse whitespace and strip control characters; null when empty or too long. */
export function cleanFolderName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  // eslint-disable-next-line no-control-regex
  const name = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return name.length >= 1 && name.length <= 60 ? name : null;
}

const isMissingTable = (error: { code?: string; message?: string }) =>
  error.code === 'PGRST205' || error.code === '42P01' || /schema cache|does not exist/i.test(error.message ?? '');

export async function listFolders(userId: string): Promise<FolderRow[]> {
  const db = createAdminClient();
  const [notes, saved] = await Promise.all([
    db.from('notes').select('folder').eq('user_id', userId),
    db.from('folders').select('name').eq('user_id', userId),
  ]);
  if (notes.error) throw new Error(notes.error.message);
  // A missing folders table only means no empty folders yet; the notes-derived list still works.
  if (saved.error && !isMissingTable(saved.error)) throw new Error(saved.error.message);

  const counts = new Map<string, number>();
  for (const n of notes.data ?? []) {
    const name = (n.folder as string | null) || DEFAULT_FOLDER;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  for (const f of saved.data ?? []) if (!counts.has(f.name)) counts.set(f.name, 0);

  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => a.name.localeCompare(b.name));
}

const sameName = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

export async function createFolder(userId: string, rawName: unknown): Promise<FolderRow> {
  const name = cleanFolderName(rawName);
  if (!name) throw new FolderError('Folder name must be 1 to 60 characters.', 400);
  if ((await listFolders(userId)).some((f) => sameName(f.name, name))) {
    throw new FolderError(`A folder named "${name}" already exists.`, 409);
  }

  const { error } = await createAdminClient().from('folders').insert({ id: newId('fld'), user_id: userId, name });
  if (error) {
    if (isMissingTable(error)) throw new FolderError(FOLDERS_TABLE_MISSING, 503);
    if (error.code === '23505') throw new FolderError(`A folder named "${name}" already exists.`, 409);
    throw new Error(error.message);
  }
  return { name, count: 0 };
}

export async function renameFolder(userId: string, from: unknown, rawTo: unknown): Promise<FolderRow> {
  const to = cleanFolderName(rawTo);
  if (typeof from !== 'string' || !from) throw new FolderError('Folder name is required.', 400);
  if (!to) throw new FolderError('Folder name must be 1 to 60 characters.', 400);
  if (from === DEFAULT_FOLDER) throw new FolderError(`"${DEFAULT_FOLDER}" is the default folder and cannot be renamed.`, 400);

  const existing = await listFolders(userId);
  const current = existing.find((f) => f.name === from);
  if (!current) throw new FolderError('Folder not found.', 404);
  if (existing.some((f) => f.name !== from && sameName(f.name, to))) {
    throw new FolderError(`A folder named "${to}" already exists.`, 409);
  }

  const db = createAdminClient();
  const moved = await db.from('notes').update({ folder: to }).eq('user_id', userId).eq('folder', from);
  if (moved.error) throw new Error(moved.error.message);
  const renamed = await db.from('folders').update({ name: to }).eq('user_id', userId).eq('name', from);
  if (renamed.error && !isMissingTable(renamed.error)) throw new Error(renamed.error.message);
  return { name: to, count: current.count };
}

/** Deleting a folder never deletes notes: they move to the default folder. */
export async function deleteFolder(userId: string, name: unknown): Promise<void> {
  if (typeof name !== 'string' || !name) throw new FolderError('Folder name is required.', 400);
  if (name === DEFAULT_FOLDER) throw new FolderError(`"${DEFAULT_FOLDER}" is the default folder and cannot be deleted.`, 400);
  if (!(await listFolders(userId)).some((f) => f.name === name)) throw new FolderError('Folder not found.', 404);

  const db = createAdminClient();
  const moved = await db.from('notes').update({ folder: DEFAULT_FOLDER }).eq('user_id', userId).eq('folder', name);
  if (moved.error) throw new Error(moved.error.message);
  const removed = await db.from('folders').delete().eq('user_id', userId).eq('name', name);
  if (removed.error && !isMissingTable(removed.error)) throw new Error(removed.error.message);
}
