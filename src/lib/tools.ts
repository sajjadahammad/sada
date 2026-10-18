import { tool } from 'ai';
import { z } from 'zod';
import { createAdminClient } from './supabase/admin';
import { store } from './store';
import { PendingApproval } from './types';

export function createWorkspaceTools(
  onApprovalCreated?: (approval: PendingApproval) => void,
  userId?: string | null
) {
  return {
    search_notes: tool({
      description: 'Search through voice notes in the workspace by keyword, topic, tag, or folder.',
      parameters: z.object({
        query: z.string().describe('Search keyword or topic in Arabic or English'),
      }),
      execute: async ({ query }) => {
        try {
          const supabase = createAdminClient();
          let q = supabase.from('notes').select('*');
          if (userId) {
            q = q.or(`user_id.eq.${userId},user_id.is.null`);
          }
          const { data: dbNotes } = await q;

          const notesList = (dbNotes && dbNotes.length > 0) ? dbNotes : store.getNotes();
          const term = (query || '').toLowerCase().trim();

          const matched = notesList.filter((n) => {
            if (!term) return true;
            return (
              n.title?.toLowerCase().includes(term) ||
              n.text?.toLowerCase().includes(term) ||
              (Array.isArray(n.tags) && n.tags.some((t: string) => t.toLowerCase().includes(term))) ||
              n.folder?.toLowerCase().includes(term)
            );
          });

          if (matched.length > 0) {
            return {
              count: matched.length,
              results: matched.map((n) => ({
                id: n.id,
                title: n.title,
                language: n.detected_language,
                folder: n.folder,
                tags: n.tags,
                duration_seconds: n.duration_seconds,
                snippet: (n.text || '').slice(0, 200),
              })),
            };
          }

          return {
            count: 0,
            query,
            message: `No notes directly matched "${query}".`,
            total_workspace_notes: notesList.length,
            available_notes: notesList.slice(0, 10).map((n) => ({
              id: n.id,
              title: n.title,
              snippet: (n.text || '').slice(0, 140),
            })),
          };
        } catch {
          const notes = store.searchNotes(query || '');
          return {
            count: notes.length,
            results: notes.map((n) => ({
              id: n.id,
              title: n.title,
              language: n.detected_language,
              folder: n.folder,
              tags: n.tags,
              duration_seconds: n.duration_seconds,
              snippet: n.text.slice(0, 140) + '...',
            })),
          };
        }
      },
    }),

    get_note: tool({
      description: 'Retrieve full transcript text and timed segments for a specific voice note by its ID.',
      parameters: z.object({
        noteId: z.string().describe('The exact note ID, e.g. note_mvdttdt6'),
      }),
      execute: async ({ noteId }) => {
        try {
          const supabase = createAdminClient();
          let q = supabase.from('notes').select('*').eq('id', noteId);
          if (userId) {
            q = q.eq('user_id', userId);
          }
          const { data: note } = await q.single();

          if (note) {
            return {
              id: note.id,
              title: note.title,
              language: note.detected_language,
              folder: note.folder,
              tags: note.tags,
              full_text: note.text,
              segments: note.segments,
              summary: note.summary || null,
            };
          }
        } catch {
          // fallback to store
        }

        const note = store.getNote(noteId);
        if (!note) {
          return { error: `Note not found with ID ${noteId}` };
        }
        return {
          id: note.id,
          title: note.title,
          language: note.detected_language,
          folder: note.folder,
          tags: note.tags,
          full_text: note.text,
          segments: note.segments,
          summary: note.summary || null,
        };
      },
    }),

    list_tasks: tool({
      description: 'List current tasks in the workspace, with optional filter by status.',
      parameters: z.object({
        status: z.enum(['pending', 'in_progress', 'completed', 'all']).optional().describe('Filter by task status'),
      }),
      execute: async ({ status }) => {
        try {
          const supabase = createAdminClient();
          let q = supabase.from('tasks').select('*');
          if (userId) {
            q = q.eq('user_id', userId);
          }
          if (status && status !== 'all') {
            q = q.eq('status', status);
          }
          const { data: tasks } = await q;
          if (tasks) {
            return {
              count: tasks.length,
              tasks,
            };
          }
        } catch {
          // fallback
        }

        const tasks = store.getTasks(status === 'all' ? undefined : status);
        return {
          count: tasks.length,
          tasks,
        };
      },
    }),

    create_tasks: tool({
      description: 'Propose creating one or more actionable tasks extracted from notes. Requires human approval before persistence.',
      parameters: z.object({
        tasks: z.array(z.object({
          title: z.string().describe('Clear concise action item title in English or Arabic'),
          due_date: z.string().optional().describe('Deadline or requested delivery date'),
          source_note_id: z.string().optional().describe('Source voice note ID'),
          source_excerpt: z.string().optional().describe('Exact quote from transcript requesting this work'),
        })).describe('List of tasks to create'),
      }),
      execute: async ({ tasks }) => {
        const approval: PendingApproval = {
          id: `appr_${Date.now().toString(36)}`,
          actionType: 'create_tasks',
          summary: `Create ${tasks.length} task(s)`,
          details: { tasks },
          status: 'pending',
          createdAt: new Date().toISOString(),
        };

        store.addApproval(approval);
        if (onApprovalCreated) {
          onApprovalCreated(approval);
        }

        return {
          status: 'pending_approval',
          approval_id: approval.id,
          task_count: tasks.length,
          proposed_tasks: tasks,
          message: 'Tasks have been prepared and require user approval before saving.',
        };
      },
    }),

    save_summary: tool({
      description: 'Update the executive summary of a voice note.',
      parameters: z.object({
        noteId: z.string().describe('ID of note to update'),
        summary: z.string().describe('1-2 sentence executive summary of deliverables'),
      }),
      execute: async ({ noteId, summary }) => {
        try {
          const supabase = createAdminClient();
          let q = supabase.from('notes').update({ summary }).eq('id', noteId);
          if (userId) {
            q = q.eq('user_id', userId);
          }
          await q;
        } catch {
          // fallback
        }

        const updated = store.updateNoteMetadata(noteId, { summary });
        return {
          success: !!updated,
          noteId,
          summary,
        };
      },
    }),
  };
}
