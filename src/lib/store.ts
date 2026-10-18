import { VoiceNote, TaskItem, PendingApproval } from './types';

// In-memory workspace state for testing agent abilities
class WorkspaceStore {
  private notes: VoiceNote[] = [
    {
      id: 'note_ar_01',
      title: 'متطلبات العميل - منصة التكنولوجيا المالية',
      detected_language: 'ar',
      duration_seconds: 48,
      created_at: '2026-10-16T14:30:00Z',
      folder: 'مشاريع العملاء',
      tags: ['fintech', 'arabic', 'urgent'],
      text: 'مرحباً يا فريق، تحدثت للتو مع العميل بخصوص منصة الدفع الجديدة. العميل يطلب بشكل عاجل إضافة لوحة تحكم متكاملة باللغة العربية مع دعم الرسوم البيانية اللحظية وتحويل العملات. الموعد النهائي لتسليم المرحلة الأولى هو يوم الخميس القادم 22 أكتوبر. ويجب أن نرسل نموذج أولي للمراجعة غداً مساءً، والتأكد من توافق واجهات برمجة التطبيقات مع المعايير المصرفية المحلية.',
      segments: [
        { id: 's1', start: 0.0, end: 7.2, text: 'مرحباً يا فريق، تحدثت للتو مع العميل بخصوص منصة الدفع الجديدة.' },
        { id: 's2', start: 7.5, end: 18.0, text: 'العميل يطلب بشكل عاجل إضافة لوحة تحكم متكاملة باللغة العربية مع دعم الرسوم البيانية اللحظية وتحويل العملات.' },
        { id: 's3', start: 18.5, end: 28.2, text: 'الموعد النهائي لتسليم المرحلة الأولى هو يوم الخميس القادم 22 أكتوبر.' },
        { id: 's4', start: 28.6, end: 42.0, text: 'ويجب أن نرسل نموذج أولي للمراجعة غداً مساءً، والتأكد من توافق واجهات برمجة التطبيقات مع المعايير المصرفية المحلية.' }
      ]
    },
    {
      id: 'note_en_02',
      title: 'Marketing Landing Page Client Review',
      detected_language: 'en',
      duration_seconds: 35,
      created_at: '2026-10-17T09:15:00Z',
      folder: 'Website Redesign',
      tags: ['design', 'frontend', 'ui-ux'],
      text: 'Hey team, here is the recap from the design review. The client loves the dark mode aesthetic, but requested three changes: first, replace the hero illustration with a dynamic interactive audio waveform preview. Second, add three customer testimonial cards right before the pricing table. Third, fix the navigation bar padding on mobile devices before our deployment on Monday.',
      segments: [
        { id: 's1', start: 0.0, end: 5.5, text: 'Hey team, here is the recap from the design review.' },
        { id: 's2', start: 5.8, end: 14.2, text: 'The client loves the dark mode aesthetic, but requested three changes:' },
        { id: 's3', start: 14.5, end: 24.0, text: 'first, replace hero illustration with dynamic interactive audio waveform preview and add three customer testimonial cards.' },
        { id: 's4', start: 24.5, end: 34.5, text: 'Third, fix navigation bar padding on mobile devices before our deployment on Monday.' }
      ]
    },
    {
      id: 'note_ar_03',
      title: 'ملاحظة صوتية - خطة الحملة الإعلانية',
      detected_language: 'ar',
      duration_seconds: 22,
      created_at: '2026-10-17T11:00:00Z',
      folder: 'التسويق',
      tags: ['marketing', 'campaign'],
      text: 'بخصوص حملة إطلاق Sada، سنركز على ميزة تحويل الملاحظات الصوتية إلى مهام فورية. نحتاج لإعداد 3 مقاطع فيديو قصيرة للتيك توك وتويتر قبل نهاية الأسبوع.',
      segments: [
        { id: 's1', start: 0.0, end: 10.0, text: 'بخصوص حملة إطلاق Sada، سنركز على ميزة تحويل الملاحظات الصوتية إلى مهام فورية.' },
        { id: 's2', start: 10.5, end: 21.5, text: 'نحتاج لإعداد 3 مقاطع فيديو قصيرة للتيك توك وتويتر قبل نهاية الأسبوع.' }
      ]
    }
  ];

  private tasks: TaskItem[] = [
    {
      id: 'task_101',
      title: 'Fix navigation bar padding on mobile devices',
      status: 'pending',
      due_date: '2026-10-19',
      source_note_id: 'note_en_02',
      source_excerpt: 'fix the navigation bar padding on mobile devices before our deployment on Monday',
      created_at: '2026-10-17T09:30:00Z'
    }
  ];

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
  getTasks(): TaskItem[] {
    return this.tasks;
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
    if (approval.toolName === 'create_tasks') {
      const items = (approval.payload.tasks as Array<{ title: string; due_date?: string; source_note_id?: string; source_excerpt?: string }>) || [];
      const created = items.map(item => this.addTask({
        title: item.title,
        status: 'pending',
        due_date: item.due_date,
        source_note_id: item.source_note_id,
        source_excerpt: item.source_excerpt
      }));
      executionResult = { created_count: created.length, tasks: created };
    } else if (approval.toolName === 'update_task') {
      const taskId = approval.payload.taskId as string;
      const updates = approval.payload.updates as Partial<TaskItem>;
      const updated = this.updateTask(taskId, updates);
      executionResult = { updated };
    } else if (approval.toolName === 'update_note_metadata') {
      const noteId = approval.payload.noteId as string;
      const updates = approval.payload.updates as { title?: string; folder?: string; tags?: string[] };
      const updated = this.updateNoteMetadata(noteId, updates);
      executionResult = { updated };
    } else if (approval.toolName === 'save_summary') {
      const noteId = approval.payload.noteId as string;
      const summary = approval.payload.summary as string;
      const updated = this.updateNoteMetadata(noteId, { summary });
      executionResult = { updated };
    }

    return { approval, result: executionResult };
  }
}

// Global singleton in development
const globalForStore = globalThis as unknown as { workspaceStore: WorkspaceStore };
export const store = globalForStore.workspaceStore || new WorkspaceStore();
if (process.env.NODE_ENV !== 'production') globalForStore.workspaceStore = store;
