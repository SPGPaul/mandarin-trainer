-- Learner settings (ticket 09): one row per Learner, written by the Settings page. For now it only
-- holds the Pinyin fading switch. No row yet means the defaults (fading on); saveSettings in
-- src/backend/supabase.ts upserts the row on the first change.
-- This project gives new tables no default privileges: every grant below is explicit.
-- Idempotent, so it can be run again in the SQL editor.

create table if not exists public.learner_settings (
  learner_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  pinyin_fading boolean not null default true,
  updated_at timestamptz not null default now()
);

alter table public.learner_settings enable row level security;
drop policy if exists "own rows" on public.learner_settings;
create policy "own rows" on public.learner_settings for all to authenticated
  using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));

revoke all on public.learner_settings from anon;
grant usage on schema public to authenticated;
-- upsert needs insert and update; select for loading (and for upsert's conflict check).
grant select, insert, update on public.learner_settings to authenticated;
