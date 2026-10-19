export interface TranscriptSegment {
  id: string;
  start: number;
  end: number;
  text: string;
}

export interface VoiceNote {
  id: string;
  title: string;
  detected_language: 'ar' | 'en';
  duration_seconds: number;
  created_at: string;
  folder: string;
  tags: string[];
  audio_url?: string;
  text: string;
  segments: TranscriptSegment[];
  summary?: string;
}

export interface TaskItem {
  id: string;
  title: string;
  status: 'pending' | 'in_progress' | 'completed';
  due_date?: string;
  source_note_id?: string;
  source_excerpt?: string;
  created_at: string;
}

export interface ToolExecutionRecord {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  result?: unknown;
  status: 'executing' | 'completed' | 'awaiting_approval' | 'rejected' | 'failed';
}

export interface PendingApproval {
  id: string;
  toolName?: 'create_tasks' | 'update_task' | 'update_note_metadata' | 'save_summary';
  actionType?: string;
  summary?: string;
  description?: string;
  details?: Record<string, unknown>;
  payload?: Record<string, unknown>;
  createdAt: string;
  status: 'pending' | 'approved' | 'rejected';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: string;
  toolCalls?: ToolExecutionRecord[];
  pendingApprovals?: PendingApproval[];
  citations?: Array<{ noteId: string; title: string; segmentText?: string }>;
}
