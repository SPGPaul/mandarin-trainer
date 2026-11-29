-- Leaderboard (ticket 08). xp_events stays limited to each Learner's own rows by RLS; this function
-- is the only way to see other Learners' XP. It returns XP per Learner and study day and nothing else
-- (no Lessons, Items, cards or timestamps). The app derives weekly XP, total XP, the Streak and last
-- week's winner from it with src/progress/rules.ts. Day-level sums are needed because the Leaderboard
-- also shows every Learner's Streak.
--
-- A study day is the Europe/Berlin date, where the hours before 04:00 still count as the day before
-- (same rule as studyDay() in src/progress/rules.ts; wall-clock arithmetic keeps it right across DST).
-- A Learner without XP gets one row with day and xp null, so they still appear on the Leaderboard.
--
-- security definer: it runs as its owner to read all xp_events and the display names in auth.users,
-- so it must only be callable by logged-in Learners. This project gives no default privileges, so
-- execute is revoked from everyone else and granted to authenticated explicitly.

create or replace function public.leaderboard()
returns table (learner_id uuid, display_name text, day date, xp integer)
language sql stable security definer set search_path = '' as $$
  select
    u.id,
    coalesce(
      nullif(u.raw_user_meta_data->>'display_name', ''),
      nullif(u.raw_user_meta_data->>'full_name', ''),
      nullif(u.raw_user_meta_data->>'name', ''),
      split_part(u.email, '@', 1)
    ),
    d.day,
    d.xp
  from auth.users u
  left join (
    select e.learner_id,
           ((e.at at time zone 'Europe/Berlin') - interval '4 hours')::date as day,
           sum(e.amount)::integer as xp
    from public.xp_events e
    group by 1, 2
  ) d on d.learner_id = u.id
  where (select auth.uid()) is not null
  order by 1, 3
$$;

revoke execute on function public.leaderboard() from public, anon;
grant usage on schema public to authenticated;
grant execute on function public.leaderboard() to authenticated;
