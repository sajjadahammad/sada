import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// Static checks on supabase/schema.sql. The original schema had `using (true)` on every policy, which let anyone
// holding the public key read and delete everyone's notes. These keep that class of mistake from coming back.

const sql = fs.readFileSync(path.resolve(__dirname, '../supabase/schema.sql'), 'utf8');
// Statements that *create* policies (drop statements legitimately mention the old names).
const createdPolicies = sql.split(';').filter((s) => /^\s*(--[^\n]*\n\s*)*create policy/i.test(s));

describe('schema.sql security', () => {
  it('has policies at all', () => {
    expect(createdPolicies.length).toBeGreaterThanOrEqual(6);
  });

  it('never creates a permissive policy (using (true) / with check (true))', () => {
    for (const policy of createdPolicies) {
      expect(policy, policy.trim().slice(0, 80)).not.toMatch(/using\s*\(\s*true\s*\)/i);
      expect(policy, policy.trim().slice(0, 80)).not.toMatch(/with\s+check\s*\(\s*true\s*\)/i);
    }
  });

  it('turns row-level security on for every table', () => {
    const tables = [...sql.matchAll(/create table if not exists public\.(\w+)/gi)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThanOrEqual(8);
    for (const t of tables) {
      expect(sql, `RLS for ${t}`).toMatch(new RegExp(`alter table public\\.${t} enable row level security`, 'i'));
    }
  });

  it('scopes user data policies to the owner', () => {
    for (const t of ['notes', 'tasks', 'conversations', 'folders']) {
      expect(sql).toMatch(new RegExp(`create policy "${t}_owner_all" on public\\.${t} for all[\\s\\S]*?auth\\.uid\\(\\) = user_id`, 'i'));
    }
  });

  it('locks the limit functions to the service role', () => {
    for (const fn of ['check_rate_limit', 'acquire_run', 'release_run', 'add_usage', 'get_usage']) {
      expect(sql).toMatch(new RegExp(`revoke all on function public\\.${fn}\\([^)]*\\) from public, anon, authenticated`, 'i'));
      expect(sql).toMatch(new RegExp(`grant execute on function public\\.${fn}\\([^)]*\\) to service_role`, 'i'));
    }
  });

  it('can be re-run: every policy is dropped before it is created', () => {
    for (const policy of createdPolicies) {
      const name = /create policy "([^"]+)"/i.exec(policy)?.[1];
      expect(name).toBeTruthy();
      expect(sql, `drop for ${name}`).toMatch(new RegExp(`drop policy if exists "${name}"`, 'i'));
    }
  });
});

describe('source code', () => {
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : [];
    });
  const files = walk(path.resolve(__dirname, '../src'));

  it('never auto-confirms an email or edits another user from a request handler', () => {
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      expect(text, f).not.toMatch(/email_confirm\s*:\s*true/);
      expect(text, f).not.toMatch(/auth\.admin\.updateUserById/);
      expect(text, f).not.toMatch(/auth\.admin\.listUsers/);
    }
  });

  it('never falls back to the public key for the service-role client', () => {
    const admin = fs.readFileSync(path.resolve(__dirname, '../src/lib/supabase/admin.ts'), 'utf8');
    expect(admin).not.toMatch(/PUBLISHABLE/);
    expect(admin).toMatch(/throw new Error/);
  });
});
