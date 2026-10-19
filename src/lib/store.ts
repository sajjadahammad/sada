import { VoiceNote, TaskItem, PendingApproval } from './types';

// In-memory workspace state for testing agent abilities
class WorkspaceStore {
  private notes: VoiceNote[] = [];
  private tasks: TaskItem[] = [];
  private approvals: PendingApproval[] = [];

  // Notes API
  getNotes(): VoiceNote[] {
    return this.notes;
  }

  getNote(id: string): VoiceNote | undefined {
    return this.notes.find(n => n.id === id);
  }

  searchNotes(query: string): VoiceNote[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.notes;
    return this.notes.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.text.toLowerCase().includes(q) ||
      n.tags.some(t => t.toLowerCase().includes(q)) ||
      n.folder.toLowerCase().includes(q)
    );
  }

  addNote(note: VoiceNote): VoiceNote {
    this.notes.unshift(note);
    return note;
  }

  deleteNote(id: string): boolean {
    const index = this.notes.findIndex(n => n.id === id);
    if (index === -1) return false;
    this.notes.splice(index, 1);
    return true;
  }

  updateNoteMetadata(id: string, updates: { title?: string; folder?: string; tags?: string[]; summary?: string }): VoiceNote | undefined {
    const note = this.getNote(id);
    if (!note) return undefined;
    if (updates.title) note.title = updates.title;
    if (updates.folder) note.folder = updates.folder;
    if (updates.tags) note.tags = updates.tags;
    if (updates.summary) note.summary = updates.summary;
    return note;
  }

  // Tasks API
  getTasks(status?: string): TaskItem[] {
    if (!status || status === 'all') return this.tasks;
    return this.tasks.filter(t => t.status === status);
  }

  getApprovals(): PendingApproval[] {
    return this.approvals;
  }

  addApproval(approval: PendingApproval): PendingApproval {
    this.approvals.unshift(approval);
    return approval;
  }

  getTask(id: string): TaskItem | undefined {
    return this.tasks.find(t => t.id === id);
  }

  addTask(task: Omit<TaskItem, 'id' | 'created_at'>): TaskItem {
    const newTask: TaskItem = {
      ...task,
      id: `task_${Date.now().toString(36)}`,
      created_at: new Date().toISOString()
    };
    this.tasks.push(newTask);
    return newTask;
  }

  updateTask(id: string, updates: Partial<TaskItem>): TaskItem | undefined {
    const task = this.getTask(id);
    if (!task) return undefined;
    Object.assign(task, updates);
    return task;
  }

  deleteTask(id: string): boolean {
    const index = this.tasks.findIndex(t => t.id === id);
    if (index === -1) return false;
    this.tasks.splice(index, 1);
    return true;
  }

  // Approvals API
  createApproval(toolName: PendingApproval['toolName'], description: string, payload: Record<string, unknown>): PendingApproval {
    const approval: PendingApproval = {
      id: `appr_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`,
      toolName,
      description,
      payload,
      createdAt: new Date().toISOString(),
      status: 'pending'
    };
    this.approvals.push(approval);
    return approval;
  }

  getApproval(id: string): PendingApproval | undefined {
    return this.approvals.find(a => a.id === id);
  }

  resolveApproval(id: string, decision: 'approved' | 'rejected'): { approval: PendingApproval; result?: unknown } | undefined {
    const approval = this.getApproval(id);
    if (!approval || approval.status !== 'pending') return undefined;

    approval.status = decision;

    if (decision === 'rejected') {
      return { approval, result: { status: 'rejected_by_user', message: 'User declined to execute this action.' } };
    }

    // Apply mutation on approval
    let executionResult: unknown = null;
    const payload = approval.payload || (approval.details as Record<string, unknown>) || {};
    if (approval.toolName === 'create_tasks') {
      const items = (payload.tasks as Array<{ title: string; due_date?: string; source_note_id?: string; source_excerpt?: string }>) || [];
      const created = items.map(item => this.addTask({
        title: item.title,
        status: 'pending',
        due_date: item.due_date,
        source_note_id: item.source_note_id,
        source_excerpt: item.source_excerpt
      }));
      executionResult = { created_count: created.length, tasks: created };
    } else if (approval.toolName === 'update_task') {
      const taskId = payload.taskId as string;
      const updates = payload.updates as Partial<TaskItem>;
      const updated = this.updateTask(taskId, updates);
      executionResult = { updated };
    } else if (approval.toolName === 'update_note_metadata') {
      const noteId = payload.noteId as string;
      const updates = payload.updates as { title?: string; folder?: string; tags?: string[] };
      const updated = this.updateNoteMetadata(noteId, updates);
      executionResult = { updated };
    } else if (approval.toolName === 'save_summary') {
      const noteId = payload.noteId as string;
      const summary = payload.summary as string;
      const updated = this.updateNoteMetadata(noteId, { summary });
      executionResult = { updated };
    }

    return { approval, result: executionResult };
  }
}

// Global singleton in development
const globalForStore = globalThis as unknown as { workspaceStore?: WorkspaceStore };
if (!globalForStore.workspaceStore || typeof globalForStore.workspaceStore.deleteNote !== 'function') {
  globalForStore.workspaceStore = new WorkspaceStore();
}
export const store = globalForStore.workspaceStore;
