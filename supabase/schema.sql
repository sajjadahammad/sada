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

alter table public.notes enable row level security;
create policy "Allow public/anon read notes" on public.notes for select using (true);
create policy "Allow authenticated/anon insert notes" on public.notes for insert with check (true);
create policy "Allow update notes" on public.notes for update using (true);
create policy "Allow delete notes" on public.notes for delete using (true);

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
create policy "Allow all access to tasks" on public.tasks for all using (true);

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
  created_at timestamptz default now()
);

alter table public.conversations enable row level security;
create policy "Allow all access to conversations" on public.conversations for all using (true);

alter table public.chat_messages enable row level security;
create policy "Allow all access to chat_messages" on public.chat_messages for all using (true);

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
