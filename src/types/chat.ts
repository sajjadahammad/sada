export type AgentRunState =
  | 'queued'
  | 'running'
  | 'awaiting_approval'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'limit_reached';

export type ApprovalDecision = 'pending' | 'approved' | 'rejected';

export interface ConversationItem {
  id: string;
  title: string;
  meta: string;
  active?: boolean;
  live?: boolean;
  delay?: string;
}

export interface AgentStepItem {
  label: string;
  doneLabel: string;
  detail: string;
  at: number;
  running?: boolean;
  done?: boolean;
  waiting?: boolean;
}

export interface ProposedTaskItem {
  id?: string;
  /** Defaults to a task; 'summary' renders the approval card as a summary save. */
  kind?: 'task' | 'summary' | 'task_update';
  title: string;
  due: string;
  src: string;
  delay?: string;
}
