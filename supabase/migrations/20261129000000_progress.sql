-- Saved progress (ticket 06): card states, review log, XP events and Lesson completions.
-- Row-level security limits every Learner to their own rows. A finished Lesson is written by
-- save_session() in one transaction; its session id makes a resent batch a no-op.

create table public.lesson_completions (
  session_id text primary key,
  learner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lesson_id text not null,
  completed_at timestamptz not null
);
create index lesson_completions_learner on public.lesson_completions (learner_id, completed_at);

create table public.card_states (
  learner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item text not null,
  due timestamptz not null,
  stability double precision not null,
  difficulty double precision not null,
  scheduled_days integer not null,
  learning_steps integer not null,
  reps integer not null,
  lapses integer not null,
  state text not null check (state in ('new', 'learning', 'review', 'relearning')),
  last_review timestamptz,
  primary key (learner_id, item)
);

create table public.review_log (
  id bigint generated always as identity primary key,
  learner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id text not null references public.lesson_completions (session_id) on delete cascade,
  item text not null,
  grade text not null check (grade in ('again', 'hard', 'good')),
  rating smallint not null check (rating between 1 and 3),
  state text not null check (state in ('new', 'learning', 'review', 'relearning')),
  due timestamptz not null,
  stability double precision not null,
  difficulty double precision not null,
  elapsed_days double precision not null,
  scheduled_days integer not null,
  reviewed_at timestamptz not null
);
create index review_log_learner on public.review_log (learner_id, reviewed_at);

create table public.xp_events (
  id bigint generated always as identity primary key,
  learner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id text references public.lesson_completions (session_id) on delete cascade,
  amount integer not null check (amount >= 0),
  reason text not null check (reason in ('lesson', 'lesson-redo', 'review')),
  lesson_id text,
  item_id text,
  at timestamptz not null
);
create index xp_events_learner on public.xp_events (learner_id, at);

alter table public.lesson_completions enable row level security;
alter table public.card_states enable row level security;
alter table public.review_log enable row level security;
alter table public.xp_events enable row level security;

create policy "own rows" on public.lesson_completions for all to authenticated
  using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));
create policy "own rows" on public.card_states for all to authenticated
  using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));
create policy "own rows" on public.review_log for all to authenticated
  using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));
create policy "own rows" on public.xp_events for all to authenticated
  using (learner_id = (select auth.uid())) with check (learner_id = (select auth.uid()));

revoke all on public.lesson_completions, public.card_states, public.review_log, public.xp_events from anon;

-- Writes one session batch (see SessionBatch in src/backend/types.ts) all or nothing.
-- security invoker: it runs as the Learner, so the policies above still apply.
create function public.save_session(batch jsonb) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not logged in';
  end if;

  insert into public.lesson_completions (session_id, learner_id, lesson_id, completed_at)
  values (batch->>'id', me, batch->>'lessonId', (batch->>'completedAt')::timestamptz)
  on conflict (session_id) do nothing;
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
  select me, batch->>'id', x->>'item', x->>'grade', (x->>'rating')::smallint, x->>'state', (x->>'due')::timestamptz,
         (x->>'stability')::float8, (x->>'difficulty')::float8, (x->>'elapsedDays')::float8,
         (x->>'scheduledDays')::int, (x->>'reviewedAt')::timestamptz
  from jsonb_array_elements(batch->'reviews') as x;

  insert into public.xp_events (learner_id, session_id, amount, reason, lesson_id, item_id, at)
  select me, batch->>'id', (x->>'amount')::int, x->>'reason', x->>'lessonId', x->>'itemId', (x->>'at')::timestamptz
  from jsonb_array_elements(batch->'xp') as x;
end;
$$;

revoke execute on function public.save_session(jsonb) from public, anon;
grant execute on function public.save_session(jsonb) to authenticated;
