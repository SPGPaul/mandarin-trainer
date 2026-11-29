-- Review sessions (ticket 07). A review session of due Items writes card states, review log and
-- XP events like a Lesson, but completes no Lesson, so it gets its own session table. The review log
-- and XP events now point at a session in either table, so their foreign keys to lesson_completions
-- go; rows still disappear with their Learner (learner_id cascades).
-- This project gives new tables no default privileges: every grant below is explicit.
-- Idempotent, so it can be run again in the SQL editor.

create table if not exists public.review_sessions (
  session_id text primary key,
  learner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  completed_at timestamptz not null
);
create index if not exists review_sessions_learner on public.review_sessions (learner_id, completed_at);

alter table public.review_sessions enable row level security;
drop policy if exists "own rows" on public.review_sessions;
create policy "own rows" on public.review_sessions for all to authenticated
  using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));

revoke all on public.review_sessions from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.review_sessions to authenticated;

alter table public.review_log drop constraint if exists review_log_session_id_fkey;
alter table public.xp_events drop constraint if exists xp_events_session_id_fkey;

-- Writes one session batch (see SessionBatch in src/backend/types.ts) all or nothing.
-- kind 'lesson' (or no kind, as before) also marks the Lesson completed; kind 'review' does not.
-- security invoker: it runs as the Learner, so the row-level security policies still apply.
create or replace function public.save_session(batch jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
  sid text := batch->>'id';
begin
  if me is null then
    raise exception 'not logged in';
  end if;

  if coalesce(batch->>'kind', 'lesson') = 'review' then
    insert into public.review_sessions (session_id, learner_id, completed_at)
    values (sid, me, (batch->>'completedAt')::timestamptz)
    on conflict (session_id) do nothing;
  else
    insert into public.lesson_completions (session_id, learner_id, lesson_id, completed_at)
    values (sid, me, batch->>'lessonId', (batch->>'completedAt')::timestamptz)
    on conflict (session_id) do nothing;
  end if;
  if not found then
    return; -- this batch was saved before
  end if;

  insert into public.card_states as c
    (learner_id, item, due, stability, difficulty, scheduled_days, learning_steps, reps, lapses, state, last_review)
  select me, x->>'item', (x->>'due')::timestamptz, (x->>'stability')::float8, (x->>'difficulty')::float8,
         (x->>'scheduledDays')::int, (x->>'learningSteps')::int, (x->>'reps')::int, (x->>'lapses')::int,
         x->>'state', (x->>'lastReview')::timestamptz
  from jsonb_array_elements(batch->'cards') as x
  on conflict (learner_id, item) do update set
    due = excluded.due, stability = excluded.stability, difficulty = excluded.difficulty,
    scheduled_days = excluded.scheduled_days, learning_steps = excluded.learning_steps,
    reps = excluded.reps, lapses = excluded.lapses, state = excluded.state, last_review = excluded.last_review;

  insert into public.review_log
    (learner_id, session_id, item, grade, rating, state, due, stability, difficulty, elapsed_days, scheduled_days, reviewed_at)
  select me, sid, x->>'item', x->>'grade', (x->>'rating')::smallint, x->>'state', (x->>'due')::timestamptz,
         (x->>'stability')::float8, (x->>'difficulty')::float8, (x->>'elapsedDays')::float8,
         (x->>'scheduledDays')::int, (x->>'reviewedAt')::timestamptz
  from jsonb_array_elements(batch->'reviews') as x;

  insert into public.xp_events (learner_id, session_id, amount, reason, lesson_id, item_id, at)
  select me, sid, (x->>'amount')::int, x->>'reason', x->>'lessonId', x->>'itemId', (x->>'at')::timestamptz
  from jsonb_array_elements(batch->'xp') as x;
end;
$$;

revoke execute on function public.save_session(jsonb) from public, anon;
grant execute on function public.save_session(jsonb) to authenticated;
