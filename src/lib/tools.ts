import { taskUpdatesSchema } from './task-updates';
import { describeTaskUpdates } from './chat-shapes';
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
export function createWorkspaceTools(userId: string, onApprovalCreated?: (approval: PendingApproval) => void, timeZone = 'UTC') {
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
    get_workspace_context: tool({
      description: 'Read recent or project-related notes alongside existing tasks for a project brief, meeting follow-through, or finding commitments without tasks. Results are bounded; disclose coverage and inspect get_note for full evidence.',
      inputSchema: z.object({ query: z.string().max(200).describe('Project, meeting, or topic; empty string for recent notes') }),
      execute: async ({ query }) => {
        try {
          const [notes, tasks] = await Promise.all([searchNotes(userId, query, 8), listTasks(userId)]);
          return {
            query,
            notes: notes.matches.map((n) => ({
              id: n.id, title: n.title, created_at: n.created_at, folder: n.folder,
              summary: n.summary?.slice(0, 1000), text: (n.text || '').slice(0, 4000),
              truncated: (n.text || '').length > 4000,
            })),
            available_notes: notes.recent.map((n) => ({ id: n.id, title: n.title })),
            tasks: tasks.slice(0, 100),
            coverage: { note_limit: 8, task_count: tasks.length, tasks_truncated: tasks.length > 100 },
          };
        } catch (err) {
          return failure(err);
        }
      },
    }),

    get_attention: tool({
      description: 'Find overdue, due today, upcoming (7 days), in-progress, and undated tasks using the user timezone. Free-text deadlines are returned separately for clarification. Completed tasks are excluded.',
      inputSchema: z.object({}),
      execute: async () => {
        try {
          const today = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
          const end = new Date(`${today}T00:00:00Z`);
          end.setUTCDate(end.getUTCDate() + 7);
          const horizon = end.toISOString().slice(0, 10);
          const tasks = (await listTasks(userId)).filter((t) => t.status !== 'completed');
          const dated = tasks.filter((t) => t.due_date && /^\d{4}-\d{2}-\d{2}$/.test(t.due_date) && !Number.isNaN(Date.parse(t.due_date)) && new Date(t.due_date).toISOString().slice(0, 10) === t.due_date)
            .sort((a, b) => a.due_date!.localeCompare(b.due_date!));
          const datedIds = new Set(dated.map((t) => t.id));
          const groups = {
            overdue: dated.filter((t) => t.due_date! < today),
            due_today: dated.filter((t) => t.due_date === today),
            upcoming: dated.filter((t) => t.due_date! > today && t.due_date! <= horizon),
            in_progress: tasks.filter((t) => t.status === 'in_progress'),
            no_deadline: tasks.filter((t) => !t.due_date),
            unclear_deadlines: tasks.filter((t) => t.due_date && !datedIds.has(t.id)),
          };
          return { today, timeZone, horizon, active_count: tasks.length,
            groups: Object.fromEntries(Object.entries(groups).map(([key, items]) => [key, { count: items.length, tasks: items.slice(0, 20), truncated: items.length > 20 }])),
          };
        } catch (err) {
          return failure(err);
        }
      },
    }),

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
      description: 'Propose editing an existing task title, deadline, or status. Use list_tasks to find the exact ID. Use YYYY-MM-DD for deadlines, null to clear. Requires user approval.',
      inputSchema: z.object({
        taskId: z.string().min(1).max(80),
        title: z.string().trim().min(1).max(500).optional(),
        status: z.enum(TASK_STATUSES).optional(),
        due_date: z.string().trim().min(1).max(100).nullable().optional(),
      }),
      execute: async ({ taskId, ...requested }) => {
        try {
          const parsed = taskUpdatesSchema.safeParse(requested);
          if (!parsed.success) return { error: 'Provide a valid title, status, or deadline change' };
          const updates = parsed.data;
          const task = (await listTasks(userId)).find((t) => t.id === taskId);
          if (!task) return { error: 'Task not found' };
          const res = await propose({
            actionType: 'update_task',
            summary: `Update "${task.title}": ${describeTaskUpdates(updates)}`,
            details: { taskId, title: task.title, updates },
          });
          if ('error' in res) return res;
          return { status: 'pending_approval', approval_id: res.approval.id, message: 'Task changes require user approval.' };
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
