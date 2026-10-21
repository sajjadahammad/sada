import type { TaskUpdates } from '@/lib/task-updates';
import type { PendingApproval } from '@/lib/types';
import type { ProposedTaskItem, ApprovalDecision } from '@/types/chat';

// Shapes shared by the chat route (which builds and saves them) and the chat UI (which renders them).

/** One row of the agent's visible progress. Structurally the same as the UI's AgentStepProps. */
export interface StepView {
  label: string;
  detail?: string;
  running?: boolean;
  done?: boolean;
  waiting?: boolean;
  opacity?: string;
}

export interface LiveApproval {
  id: string;
  proposed: ProposedTaskItem[];
  decision: ApprovalDecision;
}


export function describeTaskUpdates(updates: TaskUpdates): string {
  return [
    updates.title !== undefined ? `Title: ${updates.title}` : '',
    updates.status !== undefined ? `Status: ${updates.status}` : '',
    updates.due_date !== undefined ? `Due: ${updates.due_date ?? 'No deadline'}` : '',
  ].filter(Boolean).join(' · ');
}

export function toLiveApproval(a: PendingApproval): LiveApproval {
  return {
    id: a.id,
    decision: 'pending',
    proposed:
      a.actionType === 'update_task'
        ? [{ kind: 'task_update', title: a.details.title, due: describeTaskUpdates(a.details.updates ?? { status: a.details.status }), src: a.details.taskId }]
        : a.actionType === 'save_summary'
        ? [{ kind: 'summary', title: a.details.summary, due: '', src: a.details.noteTitle || a.details.noteId }]
        : (a.details?.tasks ?? []).map((t, idx) => ({
            title: t.title,
            due: t.due_date ? `«${t.due_date}»` : 'Not specified',
            src: t.source_note_id || 'Voice note',
            delay: `${(0.1 * idx + 0.15).toFixed(2)}s`,
          })),
  };
}

export function getToolLabels(
  toolName: string,
  args: Record<string, unknown>,
  result?: unknown
): { label: string; doneLabel: string; detail: string } {
  const failed = result && typeof result === 'object' && 'error' in result ? String((result as { error: unknown }).error) : null;
  const base = (() => {
    switch (toolName) {
      case 'get_attention':
        return { label: 'Reviewing priorities', doneLabel: 'Reviewed priorities', detail: 'Checked deadlines and unfinished work' };
      case 'get_workspace_context':
        return { label: 'Reviewing notes and tasks', doneLabel: 'Reviewed notes and tasks', detail: 'Loaded source evidence and existing tasks' };
      case 'search_notes': {
        const q = (args?.query as string) || '';
        const count = (result as { count?: number })?.count ?? 0;
        return {
          label: q ? `Searching notes for "${q}"` : 'Searching notes',
          doneLabel: 'Searched notes',
          detail: count === 1 ? '1 note found' : `${count} notes found`,
        };
      }
      case 'list_tasks': {
        const count = (result as { count?: number })?.count ?? 0;
        return {
          label: 'Checking existing tasks',
          doneLabel: 'Checked existing tasks',
          detail: count === 0 ? 'No existing tasks found' : `${count} existing task(s) checked`,
        };
      }
      case 'get_note':
        return {
          label: `Reading note transcript (${(args?.noteId as string) || ''})`,
          doneLabel: 'Read note transcript',
          detail: 'Loaded full transcript',
        };
      case 'create_tasks': {
        const tasks = (args?.tasks as Array<{ title?: string }>) || [];
        return {
          label: 'Preparing tasks',
          doneLabel: 'Prepared tasks',
          detail: `${tasks.length} new task(s), waiting for your approval`,
        };
      }
      case 'update_task':
        return { label: 'Preparing task update', doneLabel: 'Prepared task update', detail: 'Waiting for your approval' };
      case 'save_summary':
        return { label: 'Preparing summary', doneLabel: 'Prepared summary', detail: 'Waiting for your approval' };
      default:
        return { label: `Running ${toolName}`, doneLabel: `Completed ${toolName}`, detail: 'Done' };
    }
  })();
  return failed ? { ...base, doneLabel: `${base.label} (failed)`, detail: failed } : base;
}

/** What a person can act on, never the raw provider error. */
export function describeError(err: unknown): string {
  const e = err as { statusCode?: number; lastError?: { statusCode?: number } };
  const status = e?.statusCode ?? e?.lastError?.statusCode;
  if (status === 429) return 'The AI service has reached its usage limit. Please try again later.';
  if (status === 401 || status === 403) return 'The AI service is not configured correctly.';
  return 'The assistant ran into a problem. Please try again.';
}
