import type { TaskUpdates } from './task-updates';

export interface ToolExecutionRecord {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  result?: unknown;
  status: 'executing' | 'completed';
}

export interface ApprovalTask {
  title: string;
  due_date?: string;
  source_note_id?: string;
  source_excerpt?: string;
}

/** A write the agent proposed and the user must confirm. Persisted in the `approvals` table. */
export type PendingApproval = {
  id: string;
  summary: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
} & (
  | { actionType: 'update_task'; details: { taskId: string; title: string; status?: 'pending' | 'in_progress' | 'completed'; updates?: TaskUpdates } }
  | { actionType: 'create_tasks'; details: { tasks: ApprovalTask[] } }
  | { actionType: 'save_summary'; details: { noteId: string; noteTitle: string; summary: string } }
);
