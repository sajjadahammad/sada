import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

// Runs the real SQL from schema.sql (section 7) on an embedded Postgres. This is the code that enforces the
// rate limit, the concurrent-run cap and the daily token quota, so it is tested for real rather than mocked.

const schema = fs.readFileSync(path.resolve(__dirname, '../supabase/schema.sql'), 'utf8');
const section = schema.slice(schema.indexOf('-- 7. Usage limits'));

const A = '00000000-0000-0000-0000-00000000000a';
const B = '00000000-0000-0000-0000-00000000000b';

let db: PGlite;
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];

beforeAll(async () => {
  db = new PGlite();
  // Supabase provides these roles; a bare Postgres does not.
  await db.exec('create role anon; create role authenticated; create role service_role;');
  await db.exec(`create schema auth; create table auth.users (id uuid primary key);
    create table public.conversations (id text primary key, user_id uuid references auth.users(id));`);
  await db.exec(section);
});

describe('check_rate_limit', () => {
  it('allows up to the limit in a window, then refuses', async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) results.push((await one<{ ok: boolean }>("select check_rate_limit('chat:a', 3, 3600) as ok")).ok);
    expect(results).toEqual([true, true, true, false]);
  });
  it('counts each key separately', async () => {
    expect((await one<{ ok: boolean }>("select check_rate_limit('chat:someone-else', 3, 3600) as ok")).ok).toBe(true);
  });
});

describe('acquire_run / release_run', () => {
  it('hands out at most p_max slots per user, and other users are unaffected', async () => {
    const ids: Array<string | null> = [];
    for (let i = 0; i < 3; i++) ids.push((await one<{ id: string | null }>('select acquire_run($1, 2, 300) as id', [A])).id);
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[1]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[2]).toBeNull();
    expect((await one<{ id: string | null }>('select acquire_run($1, 2, 300) as id', [B])).id).not.toBeNull();
  });

  it('frees a slot on release', async () => {
    const first = (await one<{ id: string }>('select acquire_run($1, 1, 300) as id', ['00000000-0000-0000-0000-0000000000c1'])).id;
    expect((await one<{ id: string | null }>('select acquire_run($1, 1, 300) as id', ['00000000-0000-0000-0000-0000000000c1'])).id).toBeNull();
    await db.query('select release_run($1)', [first]);
    expect((await one<{ id: string | null }>('select acquire_run($1, 1, 300) as id', ['00000000-0000-0000-0000-0000000000c1'])).id).not.toBeNull();
  });

  it('lets an expired lease (a crashed server) stop blocking the user', async () => {
    const user = '00000000-0000-0000-0000-0000000000d1';
    await db.query("insert into active_runs (user_id, expires_at) values ($1, now() - interval '1 minute')", [user]);
    expect((await one<{ id: string | null }>('select acquire_run($1, 1, 300) as id', [user])).id).not.toBeNull();
  });
});

describe('add_usage / get_usage', () => {
  it('sums a user’s tokens for today and everyone’s for the global total', async () => {
    const u1 = '00000000-0000-0000-0000-0000000000e1';
    const u2 = '00000000-0000-0000-0000-0000000000e2';
    const before = await one<{ total_tokens: string }>('select * from get_usage($1)', [u1]);
    await db.query('select add_usage($1, 100)', [u1]);
    await db.query('select add_usage($1, 50)', [u1]);
    await db.query('select add_usage($1, 30)', [u2]);
    const mine = await one<{ user_tokens: string; total_tokens: string }>('select * from get_usage($1)', [u1]);
    expect(Number(mine.user_tokens)).toBe(150);
    expect(Number(mine.total_tokens) - Number(before.total_tokens)).toBe(180);
    expect(Number((await one<{ user_tokens: string }>('select * from get_usage($1)', [u2])).user_tokens)).toBe(30);
  });

  it('only counts today: yesterday’s usage does not eat today’s allowance', async () => {
    const u = '00000000-0000-0000-0000-0000000000e3';
    await db.query("insert into usage_daily (user_id, day, tokens) values ($1, (now() at time zone 'utc')::date - 1, 999999)", [u]);
    expect(Number((await one<{ user_tokens: string }>('select * from get_usage($1)', [u])).user_tokens)).toBe(0);
  });
});

describe('who may call these functions', () => {
  const canRun = async (role: string, fn: string) =>
    (await one<{ ok: boolean }>('select has_function_privilege($1, $2, $3) as ok', [role, fn, 'execute'])).ok;

  it.each([
    'check_rate_limit(text,int,int)',
    'acquire_run(uuid,int,int)',
    'release_run(uuid)',
    'add_usage(uuid,bigint)',
    'get_usage(uuid)',
    'get_conversation_usage(uuid,text)',
    'add_conversation_usage(uuid,text,bigint)',
  ])('%s: service role only', async (fn) => {
    expect(await canRun('service_role', `public.${fn}`)).toBe(true);
    expect(await canRun('anon', `public.${fn}`)).toBe(false);
    expect(await canRun('authenticated', `public.${fn}`)).toBe(false);
  });

  it('the tables have row-level security on', async () => {
    const rows = (await db.query<{ relname: string; relrowsecurity: boolean }>(
      "select relname, relrowsecurity from pg_class where relname in ('rate_limits','active_runs','usage_daily')"
    )).rows;
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.relrowsecurity)).toBe(true);
  });
});

 describe('conversation usage', () => {
  it('accumulates lifetime usage only for the owner and isolates conversations', async () => {
    await db.query('insert into auth.users (id) values ($1), ($2)', [A, B]);
    await db.query("insert into conversations (id, user_id) values ('convo_a', $1), ('convo_b', $1)", [A]);
    await db.query("select add_conversation_usage($1, 'convo_a', 100)", [A]);
    await db.query("select add_conversation_usage($1, 'convo_a', 50)", [A]);
    await db.query("select add_conversation_usage($1, 'convo_a', 900)", [B]);
    const usage = async (user: string, id: string) => Number((await one<{ n: string }>('select get_conversation_usage($1, $2) as n', [user, id])).n);
    expect(await usage(A, 'convo_a')).toBe(150);
    expect(await usage(B, 'convo_a')).toBe(0);
    expect(await usage(A, 'convo_b')).toBe(0);
  });
});
