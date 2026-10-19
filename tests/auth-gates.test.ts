import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { createFakeDb, type FakeDb } from './helpers/fake-db';

// The first version of this app answered anyone who asked. This test discovers EVERY API route on disk and proves
// that without a session it (a) answers 401 and (b) never reaches the database. A new route is covered automatically.

const h = vi.hoisted(() => ({ db: null as unknown as FakeDb }));

vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: () => h.db.client }));
vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return { ...actual, getUserId: async () => null };
});

const routeModules = import.meta.glob('../src/app/api/**/route.ts');

// Routes that are deliberately reachable without a session, with the reason.
const PUBLIC: Record<string, string> = {
  'api/mcp/route.ts': 'MCP discovery (initialize, tools/list) is public; tools/call and resources/read are gated (see mcp.test.ts)',
  'api/mcp/sse/route.ts': 'keep-alive stub that carries no data',
};

const METHODS = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] as const;
const ctx = { params: Promise.resolve({ id: 'x', noteId: 'x', conversationId: 'x' }) };

beforeEach(() => {
  h.db = createFakeDb();
});

describe('API routes require a session', () => {
  it('finds the routes (guards against the glob silently matching nothing)', () => {
    expect(Object.keys(routeModules).length).toBeGreaterThanOrEqual(12);
  });

  for (const [file, load] of Object.entries(routeModules)) {
    const short = file.replace('../src/app/', '');
    if (PUBLIC[short]) continue;

    describe(short, () => {
      for (const method of METHODS) {
        it(`${method} → 401 and no database access`, async () => {
          const mod = (await load()) as Record<string, unknown>;
          const handler = mod[method] as ((req: NextRequest, c: typeof ctx) => Promise<Response>) | undefined;
          if (!handler) return; // method not implemented by this route

          const init: ConstructorParameters<typeof NextRequest>[1] = { method };
          if (method !== 'GET' && method !== 'DELETE') init.body = JSON.stringify({});
          const res = await handler(new NextRequest(`http://localhost/${short}`, init), ctx);

          expect(res.status).toBe(401);
          expect(h.db.calls).toHaveLength(0);
          expect(h.db.rpcCalls).toHaveLength(0);
        });
      }
    });
  }
});

describe('routes that must not exist', () => {
  it('has no public sign-up or confirm endpoint (they let anyone take over or verify any account)', () => {
    const files = Object.keys(routeModules);
    expect(files.filter((f) => /api\/auth\//.test(f))).toEqual([]);
  });
});
