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
import { getNote, insertTasks, listTasks, saveSummary, searchNotes } from '@/lib/workspace';

// All executors require an authenticated user; DB errors propagate so the MCP route reports isError.

export async function executeSearchNotes(args: SearchNotesInput, userId: string): Promise<SearchNotesOutput> {
  const query = (args.query || '').trim();
  const { matches } = await searchNotes(userId, query);
  return {
    count: matches.length,
    query,
    results: matches.map((n) => ({
      id: n.id,
      title: n.title,
      preview: n.text ? n.text.slice(0, 200) + '…' : '',
      folder: n.folder ?? undefined,
      tags: n.tags ?? undefined,
      created_at: n.created_at ?? undefined,
    })),
  };
}

export async function executeReadTranscript(args: ReadTranscriptInput, userId: string): Promise<ReadTranscriptOutput> {
  const noteId = (args.noteId || '').trim();
  const note = await getNote(userId, noteId);
  if (!note) {
    return { id: noteId, title: 'Note not found', full_transcript: '', error: `Note not found for ID: ${noteId}` };
  }
  return {
    id: note.id,
    title: note.title,
    language: note.detected_language ?? undefined,
    duration_seconds: note.duration_seconds ?? undefined,
    full_transcript: note.text || '',
    segments: Array.isArray(note.segments) ? note.segments : undefined,
    summary: note.summary ?? undefined,
  };
}

export async function executeListTasks(args: ListTasksInput, userId: string): Promise<ListTasksOutput> {
  const tasks = await listTasks(userId, args.status || 'all');
  return { count: tasks.length, tasks: tasks.map((t) => ({ ...t, created_at: t.created_at ?? undefined })) };
}

// MCP clients are external agents that confirm tool calls with their own user, so there is no
// in-app approval step here (the in-app agent goes through the approvals table instead).
export async function executeCreateTasks(args: CreateTasksInput, userId: string): Promise<CreateTasksOutput> {
  const created = await insertTasks(userId, (args.tasks || []).slice(0, 50));
  return { created_count: created.length, tasks: created };
}

export async function executeSaveSummary(args: SaveSummaryInput, userId: string): Promise<SaveSummaryOutput> {
  const noteId = (args.noteId || '').trim();
  const summary = (args.summary || '').trim();
  const success = await saveSummary(userId, noteId, summary);
  return success ? { success, noteId, summary } : { success, noteId, summary, error: `Note not found for ID: ${noteId}` };
}
