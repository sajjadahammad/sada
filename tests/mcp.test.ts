import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { createFakeDb, scopedTo, type FakeDb } from './helpers/fake-db';
import { okRpc } from './helpers/rpc';

const h = vi.hoisted(() => ({ db: null as unknown as FakeDb, cookieUser: null as string | null }));

// The MCP route authenticates a Bearer token through the admin client's auth API, or falls back to the cookie session.
vi.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    ...h.db.client,
    auth: { getUser: async (token: string) => ({ data: { user: token === 'good-token' ? { id: 'user-from-token' } : null } }) },
  }),
}));
vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return { ...actual, getUserId: async () => h.cookieUser };
});

import { POST } from '@/app/api/mcp/route';

const rpc = (method: string, params?: unknown, token?: string) =>
  POST(
    new NextRequest('http://localhost/api/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    })
  );

beforeEach(() => {
  h.db = createFakeDb(() => ({ data: [] }), okRpc());
  h.cookieUser = null;
});

describe('MCP endpoint', () => {
  it('lets anyone discover the server and its tools', async () => {
    expect((await rpc('initialize')).status).toBe(200);
    const list = await (await rpc('tools/list')).json();
    expect(list.result.tools.map((t: { name: string }) => t.name)).toContain('search_notes');
  });

  it.each([
    ['tools/call', { name: 'search_notes', arguments: { query: '' } }],
    ['resources/read', { uri: 'sada://notes' }],
  ])('%s without credentials is 401 and reads nothing', async (method, params) => {
    const res = await rpc(method, params);
    expect(res.status).toBe(401);
    expect(h.db.calls).toHaveLength(0);
  });

  it('rejects a bad Bearer token', async () => {
    const res = await rpc('tools/call', { name: 'search_notes', arguments: {} }, 'forged-token');
    expect(res.status).toBe(401);
    expect(h.db.calls).toHaveLength(0);
  });

  it('runs a tool as the token’s user, scoped to that user', async () => {
    const res = await rpc('tools/call', { name: 'search_notes', arguments: { query: 'call' } }, 'good-token');
    expect(res.status).toBe(200);
    expect(h.db.on('notes').length).toBeGreaterThan(0);
    for (const call of h.db.on('notes')) expect(scopedTo(call, 'user-from-token')).toBe(true);
  });

  it('also accepts the cookie session, as the same scoped user', async () => {
    h.cookieUser = 'cookie-user';
    await rpc('resources/read', { uri: 'sada://tasks' });
    expect(scopedTo(h.db.on('tasks')[0], 'cookie-user')).toBe(true);
  });

  it('does not resolve resource names from the object prototype', async () => {
    h.cookieUser = 'cookie-user';
    const res = await rpc('resources/read', { uri: 'constructor' });
    expect((await res.json()).error.message).toMatch(/not found/i);
  });
});
