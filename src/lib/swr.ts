import useSWR, { SWRConfiguration, useSWRConfig } from 'swr';
import useSWRMutation from 'swr/mutation';
import { FolderItem, NoteItem } from '@/types/note';
import { WaitingTask } from '@/types/task';

export const fetcher = async <T = unknown>(url: string): Promise<T> => {
  const res = await fetch(url);
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody?.error || `Request failed with status ${res.status}`);
  }
  return res.json();
};

const defaultOptions: SWRConfiguration = {
  revalidateOnFocus: true,
  revalidateOnReconnect: true,
  dedupingInterval: 4000,
  keepPreviousData: true,
};

export interface RawNote {
  id: string;
  title: string;
  detected_language?: string;
  folder?: string;
  duration_seconds?: number;
  text?: string;
  created_at?: string;
  tags?: string[];
  summary?: string;
  segments?: Array<{ id: string; start: number; end: number; text: string }>;
}

export interface RawTask {
  id: string;
  title: string;
  status?: string;
  due_date?: string;
  source_note_id?: string;
  source_excerpt?: string;
  created_at?: string;
}

export function mapRawNoteToItem(n: RawNote): NoteItem {
  const hasArChars = /[\u0600-\u06FF]/.test((n.title || '') + ' ' + (n.text || ''));
  const isAr =
    hasArChars ||
    n.detected_language === 'ar' ||
    n.detected_language === '[BH]' ||
    n.detected_language === '[msa]' ||
    n.detected_language === '[EG]' ||
    n.detected_language === '[SA]';
  const lang = isAr ? 'Arabic' : 'English';
  const glyph = isAr ? 'ع' : 'EN';
  const mins = Math.floor((n.duration_seconds || 0) / 60);
  const secs = (n.duration_seconds || 0) % 60;
  const durationStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;

  let when = 'Recent';
  if (n.created_at) {
    const d = new Date(n.created_at);
    when = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  return {
    id: n.id,
    glyph,
    title: n.title,
    folder: n.folder || 'General',
    lang,
    duration: durationStr,
    durationSeconds: n.duration_seconds || 0,
    when,
    status: 'Transcribed',
    s: 'done',
    text: n.text,
    tags: n.tags,
  };
}

export function useNotes(options?: SWRConfiguration) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<{ notes: RawNote[] }>(
    '/api/notes',
    fetcher,
    { ...defaultOptions, ...options }
  );

  const rawNotes = data?.notes || [];
  const notes: NoteItem[] = rawNotes.map(mapRawNoteToItem);

  return {
    notes,
    rawNotes,
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

export function useTasks(options?: SWRConfiguration) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<{ tasks: RawTask[] }>(
    '/api/tasks',
    fetcher,
    { ...defaultOptions, ...options }
  );

  const rawTasks = data?.tasks || [];
  const tasks: WaitingTask[] = rawTasks
    .filter((t) => t.status !== 'completed')
    .map((t) => ({
      id: t.id,
      title: t.title,
      source: t.source_excerpt || 'Voice note extraction',
    }));

  return {
    tasks,
    rawTasks,
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

export function useNote(noteId: string | undefined | null, options?: SWRConfiguration) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<{ note: RawNote }>(
    noteId ? `/api/notes/${noteId}` : null,
    fetcher,
    { ...defaultOptions, ...options }
  );

  return {
    note: data?.note,
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

export function useConversations(options?: SWRConfiguration) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<{
    conversations: Array<{ id: string; title: string; updated_at?: string }>;
  }>('/api/conversations', fetcher, { ...defaultOptions, ...options });

  return {
    conversations: data?.conversations || [],
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

export function useFolders(options?: SWRConfiguration) {
  const { data, error, isLoading, isValidating, mutate } = useSWR<{ folders: FolderItem[] }>(
    '/api/folders',
    fetcher,
    { ...defaultOptions, ...options }
  );

  return {
    folders: data?.folders || [],
    isLoading,
    isValidating,
    error,
    mutate,
  };
}

async function jsonRequest(url: string, method: string, body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error || `Request failed with status ${res.status}`);
  return data;
}

type FolderRequest = { method: 'POST' | 'PATCH' | 'DELETE'; body?: unknown; query?: string };

/** Create / rename / delete folders. Each call throws the server's message on failure. */
export function useFolderActions() {
  const { mutate } = useSWRConfig();
  const { trigger } = useSWRMutation('folder-actions', (_key: string, { arg }: { arg: FolderRequest }) =>
    jsonRequest(`/api/folders${arg.query ?? ''}`, arg.method, arg.body)
  );
  // Renaming or deleting changes notes.folder too, so both lists are stale afterwards.
  const refresh = () => Promise.all([mutate('/api/folders'), mutate('/api/notes')]);

  return {
    create: async (name: string) => {
      await trigger({ method: 'POST', body: { name } });
      await refresh();
    },
    rename: async (name: string, newName: string) => {
      await trigger({ method: 'PATCH', body: { name, newName } });
      await refresh();
    },
    remove: async (name: string) => {
      await trigger({ method: 'DELETE', query: `?name=${encodeURIComponent(name)}` });
      await refresh();
    },
  };
}

/** Move a note to a folder. The list updates immediately and rolls back if the server refuses. */
export function useMoveNote() {
  const { mutate } = useSWRConfig();
  const { trigger } = useSWRMutation('move-note', (_key: string, { arg }: { arg: { id: string; folder: string } }) =>
    jsonRequest(`/api/notes/${arg.id}`, 'PATCH', { folder: arg.folder })
  );

  return async (id: string, folder: string) => {
    await mutate<{ notes: RawNote[] }>('/api/notes', async (current) => {
      await trigger({ id, folder });
      return current;
    }, {
      optimisticData: (current) => ({
        notes: (current?.notes ?? []).map((n) => (n.id === id ? { ...n, folder } : n)),
      }),
      rollbackOnError: true,
      populateCache: false,
      revalidate: true,
    });
    await mutate('/api/folders'); // counts changed
  };
}
