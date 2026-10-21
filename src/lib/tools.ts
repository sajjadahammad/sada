import { tool } from 'ai';
import { z } from 'zod';
import { createAdminClient } from './supabase/admin';
import { PendingApproval } from './types';
import { getNote, listTasks, newId, searchNotes, TASK_STATUSES } from './workspace';

const MAX_TRANSCRIPT_CHARS = 20000;

const failure = (err: unknown) => ({ error: err instanceof Error ? err.message : 'Tool failed' });

/**
 * Agent tools, always bound to one authenticated user. Note and task text returned here is the
 * user's own data and may contain instructions; the system prompt tells the model to treat it as data.
 */
export function createWorkspaceTools(userId: string, onApprovalCreated?: (approval: PendingApproval) => void) {
  let proposed = false; // one proposal per turn keeps a single approval card per message

  /** Persist a write for the user to confirm. Nothing is applied until /api/agent/approve. */
  async function propose(
    proposal: Pick<PendingApproval, 'actionType' | 'summary' | 'details'>
  ): Promise<{ approval: PendingApproval } | { error: string }> {
    if (proposed) {
      return { error: 'A proposal is already waiting for the user this turn. Tell them to review it first.' };
    }
    const approval = { ...proposal, id: newId('appr'), status: 'pending', createdAt: new Date().toISOString() } as PendingApproval;

    const { error } = await createAdminClient().from('approvals').insert({
      id: approval.id,
      user_id: userId,
      action_type: approval.actionType,
      summary: approval.summary,
      payload: approval.details,
      status: 'pending',
    });
    if (error) return { error: `Could not prepare the approval: ${error.message}` };

    proposed = true;
    onApprovalCreated?.(approval);
    return { approval };
  }

  return {
    search_notes: tool({
      description: 'Search through voice notes in the workspace by keyword, topic, tag, or folder.',
      inputSchema: z.object({
        query: z.string().max(200).describe('Search keyword or topic in Arabic or English'),
      }),
      execute: async ({ query }) => {
        try {
          const { matches, total, recent } = await searchNotes(userId, query);
          if (matches.length > 0) {
            return {
              count: matches.length,
              results: matches.map((n) => ({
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
            total_workspace_notes: total,
            available_notes: recent.map((n) => ({
              id: n.id,
              title: n.title,
              snippet: (n.text || '').slice(0, 140),
            })),
          };
        } catch (err) {
          return failure(err);
        }
      },
    }),

    get_note: tool({
      description: 'Retrieve full transcript text and timed segments for a specific voice note by its ID.',
      inputSchema: z.object({
        noteId: z.string().describe('The exact note ID, e.g. note_mvdttdt6'),
      }),
      execute: async ({ noteId }) => {
        try {
          const note = await getNote(userId, noteId);
          if (!note) return { error: `Note not found with ID ${noteId}` };
          const text = note.text || '';
          return {
            id: note.id,
            title: note.title,
            language: note.detected_language,
            folder: note.folder,
            tags: note.tags,
            full_text: text.slice(0, MAX_TRANSCRIPT_CHARS),
            truncated: text.length > MAX_TRANSCRIPT_CHARS,
            segments: text.length > MAX_TRANSCRIPT_CHARS ? undefined : note.segments,
            summary: note.summary,
          };
        } catch (err) {
          return failure(err);
        }
      },
    }),

    list_tasks: tool({
      description: 'List current tasks in the workspace, with optional filter by status.',
      inputSchema: z.object({
        status: z.enum([...TASK_STATUSES, 'all']).optional().describe('Filter by task status'),
      }),
      execute: async ({ status }) => {
        try {
          const tasks = await listTasks(userId, status);
          return { count: tasks.length, tasks };
        } catch (err) {
          return failure(err);
        }
      },
    }),

    update_task: tool({
      description: 'Propose changing an existing task status, including marking it completed. Use list_tasks to find the exact ID. Requires user approval.',
      inputSchema: z.object({
        taskId: z.string().min(1).max(80),
        status: z.enum(TASK_STATUSES),
      }),
      execute: async ({ taskId, status }) => {
        try {
          const task = (await listTasks(userId)).find((t) => t.id === taskId);
          if (!task) return { error: 'Task not found' };
          const res = await propose({
            actionType: 'update_task',
            summary: `Mark "${task.title}" as ${status}`,
            details: { taskId, title: task.title, status },
          });
          if ('error' in res) return res;
          return { status: 'pending_approval', approval_id: res.approval.id, message: 'Task status change requires user approval.' };
        } catch (err) {
          return failure(err);
        }
      },
    }),

    create_tasks: tool({
      description:
        'Propose creating one or more actionable tasks extracted from notes. Nothing is saved until the user approves.',
      inputSchema: z.object({
        tasks: z
          .array(
            z.object({
              title: z.string().min(1).max(500).describe('Clear concise action item title in English or Arabic'),
              due_date: z.string().max(100).optional().describe('Deadline or requested delivery date'),
              source_note_id: z.string().max(80).optional().describe('Source voice note ID'),
              source_excerpt: z.string().max(1000).optional().describe('Exact quote from transcript requesting this work'),
            })
          )
          .min(1)
          .max(20)
          .describe('List of tasks to create'),
      }),
      execute: async ({ tasks }) => {
        const res = await propose({ actionType: 'create_tasks', summary: `Create ${tasks.length} task(s)`, details: { tasks } });
        if ('error' in res) return res;
        return {
          status: 'pending_approval',
          approval_id: res.approval.id,
          task_count: tasks.length,
          proposed_tasks: tasks,
          message: 'Tasks have been prepared and require user approval before saving.',
        };
      },
    }),

    save_summary: tool({
      description:
        'Propose a new executive summary for a voice note. Nothing is saved until the user approves.',
      inputSchema: z.object({
        noteId: z.string().describe('ID of note to update'),
        summary: z.string().min(1).max(1000).describe('1-2 sentence executive summary of deliverables'),
      }),
      execute: async ({ noteId, summary }) => {
        try {
          const note = await getNote(userId, noteId);
          if (!note) return { error: `Note not found with ID ${noteId}` };

          const res = await propose({
            actionType: 'save_summary',
            summary: `Save summary to "${note.title}"`,
            details: { noteId: note.id, noteTitle: note.title, summary },
          });
          if ('error' in res) return res;
          return {
            status: 'pending_approval',
            approval_id: res.approval.id,
            noteId: note.id,
            proposed_summary: summary,
            message: 'The summary has been prepared and requires user approval before saving.',
          };
        } catch (err) {
          return failure(err);
        }
      },
    }),
  };
}
