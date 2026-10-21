import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { createFakeDb, scopedTo, type FakeDb } from './helpers/fake-db';

const h = vi.hoisted(() => ({ db: null as unknown as FakeDb }));
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => h.db.client }));
import { createWorkspaceTools } from '@/lib/tools';
import { toLiveApproval } from '@/lib/chat-shapes';
import type { PendingApproval } from '@/lib/types';

const options = { toolCallId: 'call_1', messages: [], context: {} };
const task = (id: string, due_date: string | null, status = 'pending') => ({ id, title: id, status, due_date });
beforeEach(() => {
  h.db = createFakeDb();
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-10-21T20:00:00Z'));
});
afterEach(() => vi.useRealTimers());

describe('attention review', () => {
  it('groups dates in the user timezone, excluding completed tasks and flagging ambiguous dates', async () => {
    h.db = createFakeDb(() => ({ data: [
      task('late', '2026-10-21'), task('today', '2026-10-22'), task('soon', '2026-10-29'),
      task('later', '2026-10-30'), task('done', '2026-10-20', 'completed'),
      task('active', null, 'in_progress'), task('unclear', 'Friday'), task('invalid', '2026-02-30'),
    ] }));
    const result = await createWorkspaceTools('u1', undefined, 'Asia/Kolkata').get_attention.execute!({}, options);
    expect(result).toMatchObject({
      today: '2026-10-22', horizon: '2026-10-29', active_count: 7,
      groups: {
        overdue: { count: 1, tasks: [{ id: 'late' }] },
        due_today: { count: 1, tasks: [{ id: 'today' }] },
        upcoming: { count: 1, tasks: [{ id: 'soon' }] },
        in_progress: { count: 1, tasks: [{ id: 'active' }] },
        no_deadline: { count: 1 }, unclear_deadlines: { count: 2 },
      },
    });
    expect(scopedTo(h.db.on('tasks')[0], 'u1')).toBe(true);
    expect(h.db.writes()).toHaveLength(0);
  });
  it('bounds groups while reporting full counts and returns the earliest deadlines first', async () => {
    h.db = createFakeDb(() => ({ data: Array.from({ length: 30 }, (_, i) => task(`task_${i}`, `2026-09-${String(30 - i).padStart(2, '0')}`)) }));
    const result = await createWorkspaceTools('u1').get_attention.execute!({}, options);
    expect(result).toMatchObject({ groups: { overdue: { count: 30, truncated: true } } });
    if (result && 'groups' in result) {
      expect(result.groups.overdue.tasks).toHaveLength(20);
      expect(result.groups.overdue.tasks[0].due_date).toBe('2026-09-01');
    }
  });
  it('handles an empty workspace without writes', async () => {
    expect(await createWorkspaceTools('u1').get_attention.execute!({}, options)).toMatchObject({ active_count: 0, groups: { overdue: { count: 0 } } });
    expect(h.db.writes()).toHaveLength(0);
  });
});

describe('evidence for project briefs, meetings and commitments', () => {
  it('returns bounded source excerpts and includes completed tasks in duplicate checks', async () => {
    h.db = createFakeDb((c) => ({ data: c.table === 'notes'
      ? [{ id: 'note_1', title: 'Project meeting', text: 'x'.repeat(4001), summary: 'Decision', created_at: '2026-10-21' }]
      : Array.from({ length: 101 }, (_, i) => task(`task_${i}`, null, 'completed')) }));
    const result = await createWorkspaceTools('u1').get_workspace_context.execute!({ query: 'Project' }, options);
    expect(result).toMatchObject({ notes: [{ id: 'note_1', truncated: true }], coverage: { note_limit: 8, task_count: 101, tasks_truncated: true } });
    if (result && 'notes' in result) {
      expect(result.notes[0].text).toHaveLength(4000);
      expect(result.tasks).toHaveLength(100);
      expect(result.tasks[0].status).toBe('completed');
    }
    for (const call of h.db.calls) expect(scopedTo(call, 'u1')).toBe(true);
    expect(h.db.writes()).toHaveLength(0);
  });
  it('returns failures instead of claiming the workspace is empty', async () => {
    h.db = createFakeDb(() => ({ error: { message: 'Unavailable' } }));
    expect(await createWorkspaceTools('u1').get_workspace_context.execute!({ query: '' }, options)).toEqual({ error: 'Unavailable' });
    expect(await createWorkspaceTools('u1').get_attention.execute!({}, options)).toEqual({ error: 'Unavailable' });
  });
});

describe('task editing proposals', () => {
  it('prepares a rename and deadline change without applying them, and displays both changes', async () => {
    h.db = createFakeDb((c) => ({ data: c.table === 'tasks' ? [task('task_1', null)] : [] }));
    const onApproval = vi.fn();
    const tools = createWorkspaceTools('u1', onApproval);
    const result = await tools.update_task.execute!({ taskId: 'task_1', title: 'New title', due_date: '2026-10-23' }, options);
    expect(result).toMatchObject({ status: 'pending_approval' });
    const approval = onApproval.mock.calls[0][0] as PendingApproval;
    expect(approval).toMatchObject({ details: { updates: { title: 'New title', due_date: '2026-10-23' } } });
    expect(toLiveApproval(approval).proposed[0].due).toBe('Title: New title · Due: 2026-10-23');
    expect(h.db.on('tasks', 'update')).toHaveLength(0);
    expect(await tools.update_task.execute!({ taskId: 'task_1', status: 'completed' }, options)).toMatchObject({ error: expect.stringContaining('already waiting') });
    expect(h.db.on('approvals', 'insert')).toHaveLength(1);
  });
  it('rejects a no-op without creating an approval', async () => {
    expect(await createWorkspaceTools('u1').update_task.execute!({ taskId: 'task_1' }, options)).toMatchObject({ error: expect.any(String) });
    expect(h.db.writes()).toHaveLength(0);
  });
});
