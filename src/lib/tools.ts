import { tool } from 'ai';
import { z } from 'zod';
import { store } from './store';
import { PendingApproval } from './types';

export function createWorkspaceTools(onApprovalCreated?: (approval: PendingApproval) => void) {
  return {
    search_notes: tool({
      description: 'Search through voice notes in the workspace by keyword, topic, tag, or folder.',
      parameters: z.object({
        query: z.string().describe('Search keyword or topic in Arabic or English')
      }),
      execute: async ({ query }) => {
        const notes = store.searchNotes(query || '');
        return {
          count: notes.length,
          results: notes.map(n => ({
            id: n.id,
            title: n.title,
            language: n.detected_language,
            folder: n.folder,
            tags: n.tags,
            duration_seconds: n.duration_seconds,
            snippet: n.text.slice(0, 140) + '...'
          }))
        };
      }
    }),

    get_note: tool({
      description: 'Retrieve full transcript text and timed segments for a specific voice note by its ID.',
      parameters: z.object({
        noteId: z.string().describe('The exact note ID, e.g. note_ar_01 or note_en_02')
      }),
      execute: async ({ noteId }) => {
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
          summary: note.summary || null
        };
      }
    }),

    list_tasks: tool({
      description: 'List current tasks in the user workspace to review open work or avoid creating duplicate tasks.',
      parameters: z.object({}),
      execute: async () => {
        const tasks = store.getTasks();
        return {
          count: tasks.length,
          tasks: tasks.map(t => ({
            id: t.id,
            title: t.title,
            status: t.status,
            due_date: t.due_date || null,
            source_note_id: t.source_note_id || null
          }))
        };
      }
    }),

    get_task: tool({
      description: 'Inspect full details of a specific task by ID.',
      parameters: z.object({
        taskId: z.string().describe('The task ID, e.g. task_101')
      }),
      execute: async ({ taskId }) => {
        const task = store.getTask(taskId);
        if (!task) return { error: `Task not found with ID ${taskId}` };
        return task;
      }
    }),

    create_tasks: tool({
      description: 'Propose creating one or more internal tasks from voice note requirements. Note: Requires user approval before creating.',
      parameters: z.object({
        tasks: z.array(z.object({
          title: z.string().describe('Clear, actionable task title'),
          due_date: z.string().optional().describe('Due date if explicitly mentioned (YYYY-MM-DD), otherwise leave empty'),
          source_note_id: z.string().optional().describe('Note ID where requirement originated'),
          source_excerpt: z.string().optional().describe('Exact quote from transcript supporting this task')
        })).min(1).describe('List of tasks to create')
      }),
      execute: async ({ tasks }) => {
        const description = `Create ${tasks.length} task(s):\n` +
          tasks.map(t => `• ${t.title}${t.due_date ? ` (Due: ${t.due_date})` : ''}`).join('\n');
        
        const approval = store.createApproval('create_tasks', description, { tasks });
        if (onApprovalCreated) onApprovalCreated(approval);

        return {
          status: 'awaiting_approval',
          approvalId: approval.id,
          message: `Proposed ${tasks.length} task(s). Waiting for user approval on card ${approval.id}.`,
          proposed_tasks: tasks
        };
      }
    }),

    update_task: tool({
      description: 'Propose updating an existing task status or due date. Requires user approval.',
      parameters: z.object({
        taskId: z.string().describe('ID of task to update'),
        updates: z.object({
          title: z.string().optional(),
          status: z.enum(['pending', 'in_progress', 'completed']).optional(),
          due_date: z.string().optional()
        }).describe('Fields to update')
      }),
      execute: async ({ taskId, updates }) => {
        const task = store.getTask(taskId);
        if (!task) return { error: `Task ${taskId} not found` };

        const description = `Update task "${task.title}": ${JSON.stringify(updates)}`;
        const approval = store.createApproval('update_task', description, { taskId, updates });
        if (onApprovalCreated) onApprovalCreated(approval);

        return {
          status: 'awaiting_approval',
          approvalId: approval.id,
          message: `Proposed update for task ${taskId}. Awaiting user approval.`,
          proposed_updates: updates
        };
      }
    }),

    update_note_metadata: tool({
      description: 'Propose renaming a note or updating its folder or tags. Requires user approval.',
      parameters: z.object({
        noteId: z.string().describe('ID of note to update'),
        updates: z.object({
          title: z.string().optional(),
          folder: z.string().optional(),
          tags: z.array(z.string()).optional()
        })
      }),
      execute: async ({ noteId, updates }) => {
        const note = store.getNote(noteId);
        if (!note) return { error: `Note ${noteId} not found` };

        const description = `Update metadata for note "${note.title}": ${JSON.stringify(updates)}`;
        const approval = store.createApproval('update_note_metadata', description, { noteId, updates });
        if (onApprovalCreated) onApprovalCreated(approval);

        return {
          status: 'awaiting_approval',
          approvalId: approval.id,
          message: `Proposed metadata update for note ${noteId}. Awaiting user approval.`
        };
      }
    }),

    save_summary: tool({
      description: 'Propose saving an AI summary to a voice note. Requires user approval.',
      parameters: z.object({
        noteId: z.string().describe('Note ID'),
        summary: z.string().describe('Comprehensive structured summary of the note')
      }),
      execute: async ({ noteId, summary }) => {
        const note = store.getNote(noteId);
        if (!note) return { error: `Note ${noteId} not found` };

        const description = `Save summary for note "${note.title}":\n${summary.slice(0, 150)}...`;
        const approval = store.createApproval('save_summary', description, { noteId, summary });
        if (onApprovalCreated) onApprovalCreated(approval);

        return {
          status: 'awaiting_approval',
          approvalId: approval.id,
          message: `Proposed saving summary to note ${noteId}. Awaiting user approval.`
        };
      }
    })
  };
}
