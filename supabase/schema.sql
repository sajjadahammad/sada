-- ==============================================================================
-- Sada Database Schema (Supabase Postgres)
-- Run this in the Supabase SQL Editor (https://supabase.com/dashboard/project/bxfsvatjnkbfjbowovox/sql)
-- ==============================================================================

-- 1. Profiles Table linked to auth.users
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  preferred_language text default 'en',
  created_at timestamptz default now()
);

alter table public.profiles enable row level security;
drop policy if exists "Allow users to read their own profile" on public.profiles;
drop policy if exists "Allow users to update their own profile" on public.profiles;
create policy "Allow users to read their own profile" on public.profiles for select using (auth.uid() = id);
create policy "Allow users to update their own profile" on public.profiles for update using (auth.uid() = id);

-- 2. Notes Table
create table if not exists public.notes (
  id text primary key,
  user_id uuid references auth.users on delete set null,
  title text not null,
  detected_language text default 'ar',
  duration_seconds integer default 0,
  created_at timestamptz default now(),
  folder text default 'General',
  tags text[] default array[]::text[],
  text text default '',
  segments jsonb default '[]'::jsonb,
  summary text
);

-- RLS: rows are private to their owner. The Next.js server uses the service-role key (bypasses RLS)
-- and scopes every query by user_id itself; these policies protect direct access with the anon key.
alter table public.notes enable row level security;
drop policy if exists "Allow public/anon read notes" on public.notes;
drop policy if exists "Allow authenticated/anon insert notes" on public.notes;
drop policy if exists "Allow update notes" on public.notes;
drop policy if exists "Allow delete notes" on public.notes;
drop policy if exists "notes_owner_all" on public.notes;
create policy "notes_owner_all" on public.notes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists notes_user_created_idx on public.notes (user_id, created_at desc);

-- 3. Tasks Table
create table if not exists public.tasks (
  id text primary key,
  user_id uuid references auth.users on delete set null,
  title text not null,
  status text default 'pending',
  due_date text,
  source_note_id text references public.notes(id) on delete set null,
  source_excerpt text,
  created_at timestamptz default now()
);

alter table public.tasks enable row level security;
drop policy if exists "Allow all access to tasks" on public.tasks;
drop policy if exists "tasks_owner_all" on public.tasks;
create policy "tasks_owner_all" on public.tasks for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists tasks_user_created_idx on public.tasks (user_id, created_at desc);

-- 4. Conversations & Chat Messages
create table if not exists public.conversations (
  id text primary key,
  user_id uuid references auth.users on delete set null,
  title text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.chat_messages (
  id text primary key,
  conversation_id text references public.conversations(id) on delete cascade,
  role text not null,
  content text not null,
  meta text,
  steps jsonb,
  citations jsonb,
  approval jsonb,
  reasoning text,
  created_at timestamptz default now()
);

-- Model reasoning trace; IFM requires assistant turns to be replayed with it verbatim.
alter table public.chat_messages add column if not exists reasoning text;
-- Which model produced an assistant message (reasoning is tied to the model that wrote it).
alter table public.chat_messages add column if not exists model text;

alter table public.conversations enable row level security;
drop policy if exists "Allow all access to conversations" on public.conversations;
drop policy if exists "conversations_owner_all" on public.conversations;
create policy "conversations_owner_all" on public.conversations for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create index if not exists conversations_user_updated_idx on public.conversations (user_id, updated_at desc);

alter table public.chat_messages enable row level security;
drop policy if exists "Allow all access to chat_messages" on public.chat_messages;
drop policy if exists "chat_messages_owner_all" on public.chat_messages;
create policy "chat_messages_owner_all" on public.chat_messages for all
  using (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.conversations c where c.id = conversation_id and c.user_id = auth.uid()));
create index if not exists chat_messages_convo_created_idx on public.chat_messages (conversation_id, created_at);

-- 3b. Folders. A note's folder is the text in notes.folder; this table lets a folder exist before it has notes.
create table if not exists public.folders (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  created_at timestamptz default now()
);
create unique index if not exists folders_user_name_idx on public.folders (user_id, lower(name));

alter table public.folders enable row level security;
drop policy if exists "folders_owner_all" on public.folders;
create policy "folders_owner_all" on public.folders for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 4b. Agent approvals (human-in-the-loop). Written only by the server (service role).
create table if not exists public.approvals (
  id text primary key,
  user_id uuid not null references auth.users on delete cascade,
  action_type text not null,
  summary text,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

alter table public.approvals enable row level security;
drop policy if exists "approvals_owner_read" on public.approvals;
create policy "approvals_owner_read" on public.approvals for select using (auth.uid() = user_id);

-- 5. Insert initial seed data into notes and tasks
insert into public.notes (id, title, detected_language, duration_seconds, created_at, folder, tags, text, segments, summary)
values 
(
  'note_ar_01',
  'متطلبات العميل - منصة التكنولوجيا المالية',
  'ar',
  48,
  now() - interval '2 days',
  'مشاريع العملاء',
  array['fintech', 'arabic', 'urgent'],
  'مرحباً يا فريق، تحدثت للتو مع العميل بخصوص منصة الدفع الجديدة. العميل يطلب بشكل عاجل إضافة لوحة تحكم متكاملة باللغة العربية مع دعم الرسوم البيانية اللحظية وتحويل العملات. الموعد النهائي لتسليم المرحلة الأولى هو يوم الخميس القادم 22 أكتوبر. ويجب أن نرسل نموذج أولي للمراجعة غداً مساءً، والتأكد من توافق واجهات برمجة التطبيقات مع المعايير المصرفية المحلية.',
  '[{"id":"s1","start":0.0,"end":7.2,"text":"مرحباً يا فريق، تحدثت للتو مع العميل بخصوص منصة الدفع الجديدة."},{"id":"s2","start":7.5,"end":18.0,"text":"العميل يطلب بشكل عاجل إضافة لوحة تحكم متكاملة باللغة العربية مع دعم الرسوم البيانية اللحظية وتحويل العملات."},{"id":"s3","start":18.5,"end":28.2,"text":"الموعد النهائي لتسليم المرحلة الأولى هو يوم الخميس القادم 22 أكتوبر."},{"id":"s4","start":28.6,"end":42.0,"text":"ويجب أن نرسل نموذج أولي للمراجعة غداً مساءً، والتأكد من توافق واجهات برمجة التطبيقات مع المعايير المصرفية المحلية."}]'::jsonb,
  'العميل يطلب إضافة لوحة تحكم باللغة العربية مع دعم الرسوم البيانية اللحظية وتحويل العملات قبل يوم الخميس القادم 22 أكتوبر.'
),
(
  'note_en_02',
  'Marketing Landing Page Client Review',
  'en',
  35,
  now() - interval '1 day',
  'Website Redesign',
  array['design', 'frontend', 'ui-ux'],
  'Hey team, here is the recap from the design review. The client loves the dark mode aesthetic, but requested three changes: first, replace the hero illustration with a dynamic interactive audio waveform preview. Second, add three customer testimonial cards right before the pricing table. Third, fix the navigation bar padding on mobile devices before our deployment on Monday.',
  '[{"id":"s1","start":0.0,"end":5.5,"text":"Hey team, here is the recap from the design review."},{"id":"s2","start":5.8,"end":14.2,"text":"The client loves the dark mode aesthetic, but requested three changes:"},{"id":"s3","start":14.5,"end":24.0,"text":"first, replace hero illustration with dynamic interactive audio waveform preview and add three customer testimonial cards."},{"id":"s4","start":24.5,"end":34.5,"text":"Third, fix navigation bar padding on mobile devices before our deployment on Monday."}]'::jsonb,
  'The client requested replacing the hero illustration with an audio waveform preview, adding three testimonial cards, and fixing mobile navigation padding before Monday.'
),
(
  'note_ar_03',
  'ملاحظة صوتية - خطة الحملة الإعلانية',
  'ar',
  22,
  now() - interval '4 hours',
  'التسويق',
  array['marketing', 'campaign'],
  'بخصوص حملة إطلاق Sada، سنركز على ميزة تحويل الملاحظات الصوتية إلى مهام فورية. نحتاج لإعداد 3 مقاطع فيديو قصيرة للتيك توك وتويتر قبل نهاية الأسبوع.',
  '[{"id":"s1","start":0.0,"end":10.0,"text":"بخصوص حملة إطلاق Sada، سنركز على ميزة تحويل الملاحظات الصوتية إلى مهام فورية."},{"id":"s2","start":10.5,"end":21.5,"text":"نحتاج لإعداد 3 مقاطع فيديو قصيرة للتيك توك وتويتر قبل نهاية الأسبوع."}]'::jsonb,
  'خطة الحملة الإعلانية لإطلاق Sada تركز على إعداد 3 مقاطع فيديو قصيرة للتيك توك وتويتر قبل نهاية الأسبوع.'
)
on conflict (id) do nothing;

insert into public.tasks (id, title, status, due_date, source_note_id, source_excerpt, created_at)
values
(
  'task_101',
  'Fix navigation bar padding on mobile devices',
  'pending',
  '2026-10-19',
  'note_en_02',
  'fix the navigation bar padding on mobile devices before our deployment on Monday',
  now() - interval '1 day'
)
on conflict (id) do nothing;

-- 6. Seed rows above have no owner and are invisible under owner-only RLS. Give them to the demo
-- account (a no-op if it does not exist). Any other ownerless rows must be claimed manually, e.g.
--   update public.notes set user_id = '<your-user-uuid>' where user_id is null;
update public.notes set user_id = (select id from auth.users where email = 'demo@sada.studio' limit 1)
  where user_id is null and id in ('note_ar_01', 'note_en_02', 'note_ar_03');
update public.tasks set user_id = (select id from auth.users where email = 'demo@sada.studio' limit 1)
  where user_id is null and id = 'task_101';

-- 7. Usage limits shared by every server instance (rate limit, concurrent runs, daily token quota).
-- Service-role only: RLS is on with no policies, and the functions are not executable by anon/authenticated.
create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

create table if not exists public.active_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  expires_at timestamptz not null
);
create index if not exists active_runs_user_idx on public.active_runs (user_id);

create table if not exists public.usage_daily (
  user_id uuid not null,
  day date not null default ((now() at time zone 'utc')::date),
  tokens bigint not null default 0,
  primary key (user_id, day)
);

alter table public.rate_limits enable row level security;
alter table public.active_runs enable row level security;
alter table public.usage_daily enable row level security;

-- Fixed-window counter. Returns true while the caller is within p_limit for the current window.
create or replace function public.check_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean language plpgsql as $$
declare
  w timestamptz := to_timestamp(floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds);
  c int;
begin
  insert into public.rate_limits (key, window_start, count) values (p_key, w, 1)
  on conflict (key, window_start) do update set count = public.rate_limits.count + 1
  returning count into c;
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;
  return c <= p_limit;
end $$;

-- Lease a concurrent-run slot; returns null when the user already has p_max. Leases expire on their own.
create or replace function public.acquire_run(p_user uuid, p_max int, p_ttl_seconds int)
returns uuid language plpgsql as $$
declare
  n int;
  rid uuid;
begin
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  delete from public.active_runs where user_id = p_user and expires_at < now();
  select count(*) into n from public.active_runs where user_id = p_user;
  if n >= p_max then
    return null;
  end if;
  insert into public.active_runs (user_id, expires_at)
  values (p_user, now() + make_interval(secs => p_ttl_seconds))
  returning id into rid;
  return rid;
end $$;

create or replace function public.release_run(p_id uuid)
returns void language sql as $$
  delete from public.active_runs where id = p_id;
$$;

create or replace function public.add_usage(p_user uuid, p_tokens bigint)
returns void language sql as $$
  insert into public.usage_daily (user_id, tokens) values (p_user, p_tokens)
  on conflict (user_id, day) do update set tokens = public.usage_daily.tokens + excluded.tokens;
$$;

create or replace function public.get_usage(p_user uuid)
returns table (user_tokens bigint, total_tokens bigint) language sql stable as $$
  select
    coalesce((select tokens from public.usage_daily where user_id = p_user and day = (now() at time zone 'utc')::date), 0),
    coalesce((select sum(tokens) from public.usage_daily where day = (now() at time zone 'utc')::date), 0)::bigint;
$$;

revoke all on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
revoke all on function public.acquire_run(uuid, int, int) from public, anon, authenticated;
revoke all on function public.release_run(uuid) from public, anon, authenticated;
revoke all on function public.add_usage(uuid, bigint) from public, anon, authenticated;
revoke all on function public.get_usage(uuid) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;
grant execute on function public.acquire_run(uuid, int, int) to service_role;
grant execute on function public.release_run(uuid) to service_role;
grant execute on function public.add_usage(uuid, bigint) to service_role;
grant execute on function public.get_usage(uuid) to service_role;

-- Lifetime conversation usage, separate from daily user totals.
create table if not exists public.conversation_usage (
  conversation_id text primary key references public.conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  tokens bigint not null default 0 check (tokens >= 0)
);
alter table public.conversation_usage enable row level security;

create or replace function public.get_conversation_usage(p_user uuid, p_conversation text)
returns bigint language sql security definer set search_path = public as $$
  select coalesce((select tokens from public.conversation_usage where user_id = p_user and conversation_id = p_conversation), 0);
$$;
create or replace function public.add_conversation_usage(p_user uuid, p_conversation text, p_tokens bigint)
returns void language sql security definer set search_path = public as $$
  insert into public.conversation_usage (conversation_id, user_id, tokens)
  select id, user_id, p_tokens from public.conversations where id = p_conversation and user_id = p_user and p_tokens > 0
  on conflict (conversation_id) do update set tokens = public.conversation_usage.tokens + excluded.tokens;
$$;
revoke all on function public.get_conversation_usage(uuid, text) from public, anon, authenticated;
revoke all on function public.add_conversation_usage(uuid, text, bigint) from public, anon, authenticated;
grant execute on function public.get_conversation_usage(uuid, text) to service_role;
grant execute on function public.add_conversation_usage(uuid, text, bigint) to service_role;
