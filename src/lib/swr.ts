import useSWR, { SWRConfiguration } from 'swr';
import { NoteItem } from '@/types/note';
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
    folder: n.folder || 'Recent Recordings',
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
