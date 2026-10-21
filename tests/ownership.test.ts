import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { createFakeDb, scopedTo, type Call, type FakeDb, type Reply } from './helpers/fake-db';
import { okRpc } from './helpers/rpc';

// Every query goes through the service-role client, which ignores row-level security. These tests prove each route
// scopes its queries to the signed-in user and refuses before changing anything when the row isn't theirs.

const U1 = '11111111-1111-1111-1111-111111111111';
const h = vi.hoisted(() => ({ db: null as unknown as FakeDb, userId: null as string | null }));

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => h.db.client }));
vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return { ...actual, getUserId: async () => h.userId };
});

import { createWorkspaceTools } from '@/lib/tools';
import * as tasks from '@/app/api/tasks/route';
import * as note from '@/app/api/notes/[noteId]/route';
import * as notes from '@/app/api/notes/route';
import * as convo from '@/app/api/conversations/[id]/route';
import * as convos from '@/app/api/conversations/route';
import * as approve from '@/app/api/agent/approve/route';
import * as folders from '@/app/api/folders/route';

const req = (path: string, method: string, body?: unknown) =>
  new NextRequest(`http://localhost${path}`, {
    method,
    headers: body ? { 'content-type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
const idCtx = { params: Promise.resolve({ id: 'convo_a', noteId: 'note_a' }) };
const setup = (respond?: (c: Call) => Reply) => {
  h.db = createFakeDb(respond, okRpc());
  h.userId = U1;
};

beforeEach(() => setup());

describe('tasks', () => {
  it('PATCH only touches the signed-in user’s task', async () => {
    setup((c) => (c.op === 'update' ? { data: [{ id: 'task_a', status: 'completed' }] } : { data: [] }));
    const res = await tasks.PATCH(req('/api/tasks', 'PATCH', { id: 'task_a', status: 'completed' }));
    expect(res.status).toBe(200);
    const [update] = h.db.on('tasks', 'update');
    expect(scopedTo(update, U1)).toBe(true);
    expect(update.filters).toContainEqual(['eq', 'id', 'task_a']);
  });

  it('PATCH ignores fields it does not allow (e.g. reassigning the owner)', async () => {
    setup((c) => (c.op === 'update' ? { data: [{ id: 'task_a' }] } : { data: [] }));
    await tasks.PATCH(req('/api/tasks', 'PATCH', { id: 'task_a', status: 'completed', user_id: 'someone-else' }));
    expect(h.db.on('tasks', 'update')[0].payload).toEqual({ status: 'completed' });
  });

  it('PATCH answers 404 when the task is not theirs', async () => {
    setup(() => ({ data: [] }));
    expect((await tasks.PATCH(req('/api/tasks', 'PATCH', { id: 'task_a', status: 'completed' }))).status).toBe(404);
  });

  it('DELETE is scoped to the user and 404s for someone else’s task', async () => {
    setup((c) => (c.op === 'delete' ? { data: [] } : { data: [] }));
    expect((await tasks.DELETE(req('/api/tasks?id=task_a', 'DELETE'))).status).toBe(404);
    expect(scopedTo(h.db.on('tasks', 'delete')[0], U1)).toBe(true);
  });

  it('POST always stamps the caller as owner, whatever the body says', async () => {
    setup((c) => (c.op === 'insert' ? { data: [{ id: 'task_new' }] } : { data: [] }));
    await tasks.POST(req('/api/tasks', 'POST', { title: 'Do it', user_id: 'someone-else' }));
    const rows = h.db.on('tasks', 'insert')[0].payload as Array<{ user_id: string }>;
    expect(rows.every((r) => r.user_id === U1)).toBe(true);
  });
});

describe('notes', () => {
  it('DELETE checks ownership BEFORE changing anything (it once wiped tasks first)', async () => {
    setup(() => ({ data: null })); // ownership lookup finds nothing
    const res = await note.DELETE(req('/api/notes/note_a', 'DELETE'), idCtx);
    expect(res.status).toBe(404);
    expect(h.db.writes()).toHaveLength(0);
  });

  it('DELETE of an owned note removes its tasks and the note, both scoped to the user', async () => {
    setup((c) => (c.op === 'select' ? { data: [{ id: 'note_a' }] } : { data: [] }));
    const res = await note.DELETE(req('/api/notes/note_a', 'DELETE'), idCtx);
    expect(res.status).toBe(200);
    expect(h.db.calls[0].op).toBe('select'); // ownership first
    for (const c of h.db.writes()) expect(scopedTo(c, U1), `${c.op} ${c.table}`).toBe(true);
    expect(h.db.writes().map((c) => c.table).sort()).toEqual(['notes', 'tasks']);
  });

  it('GET is scoped to the user', async () => {
    setup(() => ({ data: null }));
    expect((await note.GET(req('/api/notes/note_a', 'GET'), idCtx)).status).toBe(404);
    expect(scopedTo(h.db.on('notes')[0], U1)).toBe(true);
  });

  it('POST refuses an id that belongs to another user and writes nothing', async () => {
    setup((c) => (c.op === 'select' ? { data: [{ user_id: 'someone-else' }] } : { data: [] }));
    const res = await notes.POST(req('/api/notes', 'POST', { id: 'note_taken', title: 'x' }));
    expect(res.status).toBe(409);
    expect(h.db.writes()).toHaveLength(0);
  });

  it('POST rejects ids that could break out of a path or filter', async () => {
    expect((await notes.POST(req('/api/notes', 'POST', { id: '../../etc', title: 'x' }))).status).toBe(400);
    expect(h.db.calls).toHaveLength(0);
  });

  it('POST saves under the caller, ignoring a user_id in the body', async () => {
    setup((c) => (c.op === 'upsert' ? { data: [{ id: 'note_new' }] } : { data: [] }));
    await notes.POST(req('/api/notes', 'POST', { id: 'note_new', title: 'x', user_id: 'someone-else' }));
    expect((h.db.on('notes', 'upsert')[0].payload as { user_id: string }).user_id).toBe(U1);
  });
});

describe('conversations', () => {
  it('GET of a conversation that is not theirs is 404 and never reads its messages', async () => {
    setup(() => ({ data: null }));
    expect((await convo.GET(req('/api/conversations/convo_a', 'GET'), idCtx)).status).toBe(404);
    expect(h.db.on('chat_messages')).toHaveLength(0);
  });

  it('DELETE is scoped to the user', async () => {
    await convo.DELETE(req('/api/conversations/convo_a', 'DELETE'), idCtx);
    expect(scopedTo(h.db.on('conversations', 'delete')[0], U1)).toBe(true);
  });

  it('exposes no way to write chat messages from the browser (history is saved by the server)', () => {
    expect((convo as Record<string, unknown>).POST).toBeUndefined();
  });

  it('POST creates with a server-generated id, ignoring a client-chosen one', async () => {
    setup((c) => (c.op === 'insert' ? { data: [{ id: 'convo_x' }] } : { data: [] }));
    await convos.POST(req('/api/conversations', 'POST', { id: 'convo_hijack', title: 'hi' }));
    const row = h.db.on('conversations', 'insert')[0].payload as { id: string; user_id: string };
    expect(row.id).toMatch(/^convo_[a-f0-9]{12}$/);
    expect(row.id).not.toBe('convo_hijack');
    expect(row.user_id).toBe(U1);
  });
});

describe('approvals', () => {
  const claimed = { id: 'appr_1', action_type: 'create_tasks', payload: { tasks: [{ title: 'Ship it' }] } };

  it('claims the approval atomically for this user and only while pending', async () => {
    setup((c) => (c.table === 'approvals' && c.op === 'update' ? { data: [claimed] } : { data: [{ id: 'task_1' }] }));
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }));
    expect(res.status).toBe(200);
    const claim = h.db.on('approvals', 'update')[0];
    expect(claim.filters).toContainEqual(['eq', 'status', 'pending']);
    expect(scopedTo(claim, U1)).toBe(true);
  });

  it.each([true, false])('applies a task status approval only to an owned task (exists=%s)', async (exists) => {
    setup((c) => {
      if (c.table === 'approvals') return { data: [{ id: 'appr_1', action_type: 'update_task', payload: { taskId: 'task_a', status: 'completed' } }] };
      return { data: exists ? [{ id: 'task_a', status: 'completed' }] : [] };
    });
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }));
    expect(res.status).toBe(exists ? 200 : 404);
    const update = h.db.on('tasks', 'update')[0];
    expect(scopedTo(update, U1)).toBe(true);
    expect(update.payload).toEqual({ status: 'completed' });
    expect(update.filters).toContainEqual(['eq', 'id', 'task_a']);
  });

  it('creates the tasks for the caller when approved', async () => {
    setup((c) => (c.table === 'approvals' && c.op === 'update' ? { data: [claimed] } : { data: [{ id: 'task_1' }] }));
    await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }));
    const rows = h.db.on('tasks', 'insert')[0].payload as Array<{ user_id: string; title: string }>;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ user_id: U1, title: 'Ship it' });
  });

  it('a second click (or replay) applies nothing: 404 and no tasks written', async () => {
    setup(() => ({ data: [] })); // the claim matches no pending row
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }));
    expect(res.status).toBe(404);
    expect(h.db.on('tasks')).toHaveLength(0);
  });

  it('rejecting writes no tasks', async () => {
    setup((c) => (c.table === 'approvals' && c.op === 'update' ? { data: [claimed] } : { data: [] }));
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'rejected' }));
    expect(res.status).toBe(200);
    expect(h.db.on('tasks')).toHaveLength(0);
  });

  it('puts the approval back to pending if applying it fails, so the user can retry', async () => {
    setup((c) => {
      if (c.table === 'approvals' && c.op === 'update') return { data: [claimed] };
      if (c.table === 'tasks' && c.op === 'insert') return { error: { message: 'db down' } };
      return { data: [] };
    });
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }));
    expect(res.status).toBe(500);
    const updates = h.db.on('approvals', 'update');
    expect(updates[updates.length - 1].payload).toEqual({ status: 'pending' });
  });

  it('applies a summary approval to the note, scoped to the user', async () => {
    const summary = { id: 'appr_2', action_type: 'save_summary', payload: { noteId: 'note_a', summary: 'Short.' } };
    setup((c) => {
      if (c.table === 'approvals' && c.op === 'update') return { data: [summary] };
      if (c.table === 'notes' && c.op === 'update') return { data: [{ id: 'note_a' }] };
      return { data: [] };
    });
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_2', decision: 'approved' }));
    expect(res.status).toBe(200);
    const noteUpdate = h.db.on('notes', 'update')[0];
    expect(noteUpdate.payload).toEqual({ summary: 'Short.' });
    expect(scopedTo(noteUpdate, U1)).toBe(true);
  });

  it('validates input before touching the database', async () => {
    const res = await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'a/b', decision: 'approved' }));
    expect(res.status).toBe(400);
    expect(h.db.calls).toHaveLength(0);
  });
});

describe('folders', () => {
  it('deleting a folder moves only the caller’s notes to General and never deletes notes', async () => {
    setup((c) => (c.table === 'notes' && c.op === 'select' ? { data: [{ folder: 'Old' }] } : { data: [] }));
    const res = await folders.DELETE(req('/api/folders?name=Old', 'DELETE'));
    expect(res.status).toBe(200);
    const move = h.db.on('notes', 'update')[0];
    expect(move.payload).toEqual({ folder: 'General' });
    expect(scopedTo(move, U1)).toBe(true);
    expect(h.db.on('notes', 'delete')).toHaveLength(0);
  });

  it('the default folder cannot be deleted or renamed', async () => {
    expect((await folders.DELETE(req('/api/folders?name=General', 'DELETE'))).status).toBe(400);
    expect((await folders.PATCH(req('/api/folders', 'PATCH', { name: 'General', newName: 'X' }))).status).toBe(400);
  });

  it('refuses a duplicate name regardless of case', async () => {
    setup((c) => (c.table === 'notes' ? { data: [{ folder: 'Clients' }] } : { data: [] }));
    const res = await folders.POST(req('/api/folders', 'POST', { name: 'clients' }));
    expect(res.status).toBe(409);
    expect(h.db.on('folders', 'insert')).toHaveLength(0);
  });

  it('explains how to fix a database that has no folders table yet', async () => {
    setup((c) => {
      if (c.table === 'folders' && c.op === 'insert') return { error: { message: "Could not find the table 'public.folders' in the schema cache", code: 'PGRST205' } };
      if (c.table === 'folders') return { error: { message: 'schema cache', code: 'PGRST205' } };
      return { data: [] };
    });
    const res = await folders.POST(req('/api/folders', 'POST', { name: 'New' }));
    expect(res.status).toBe(503);
    expect((await res.json()).error).toMatch(/schema\.sql/);
  });

  it('listing still works without the folders table (derived from notes)', async () => {
    setup((c) => {
      if (c.table === 'folders') return { error: { message: 'schema cache', code: 'PGRST205' } };
      return { data: [{ folder: 'A' }, { folder: 'A' }, { folder: null }] };
    });
    const res = await folders.GET();
    expect((await res.json()).folders).toEqual([
      { name: 'A', count: 2 },
      { name: 'General', count: 1 },
    ]);
  });
});

describe('agent task status tool', () => {
  it.each([true, false])('only proposes updates for owned tasks (exists=%s)', async (exists) => {
    setup((c) => ({ data: c.table === 'tasks' && exists ? [{ id: 'task_a', title: 'Todo 1' }] : [] }));
    const tools = createWorkspaceTools(U1);
    const result = await tools.update_task.execute!({ taskId: 'task_a', status: 'completed' }, { toolCallId: 'tc1', messages: [], context: {} });
    expect(scopedTo(h.db.on('tasks')[0], U1)).toBe(true);
    expect(h.db.on('tasks', 'update')).toHaveLength(0);
    if (exists) {
      expect(result).toMatchObject({ status: 'pending_approval' });
      expect(h.db.on('approvals', 'insert')[0].payload).toMatchObject({ user_id: U1, action_type: 'update_task', payload: { taskId: 'task_a', updates: { status: 'completed' } } });
    } else {
      expect(result).toEqual({ error: 'Task not found' });
      expect(h.db.writes()).toHaveLength(0);
    }
  });
});

describe('approved task edits', () => {
  it('applies just the requested title and deadline, keeping other fields unchanged', async () => {
    setup((c) => c.table === 'approvals'
      ? { data: [{ action_type: 'update_task', payload: { taskId: 'task_a', updates: { title: 'Renamed', due_date: null } } }] }
      : { data: [{ id: 'task_a' }] });
    expect((await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }))).status).toBe(200);
    const update = h.db.on('tasks', 'update')[0];
    expect(update.payload).toEqual({ title: 'Renamed', due_date: null });
    expect(scopedTo(update, U1)).toBe(true);
  });
  it.each([{}, { title: ' ' }, { status: 'deleted' }, { user_id: 'other' }, { due_date: 12 }])('rejects invalid stored patches: %j', async (updates) => {
    setup(() => ({ data: [{ action_type: 'update_task', payload: { taskId: 'task_a', updates } }] }));
    expect((await approve.POST(req('/api/agent/approve', 'POST', { approvalId: 'appr_1', decision: 'approved' }))).status).toBe(500);
    expect(h.db.on('tasks', 'update')).toHaveLength(0);
    expect(h.db.on('approvals', 'update').at(-1)?.payload).toEqual({ status: 'pending' });
  });
});
