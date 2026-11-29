-- Table privileges for the progress tables of 20261129000000_progress.sql.
-- This project gives new tables no default privileges, so without these grants every read by a
-- logged-in Learner failed with 403 (permission denied). RLS still limits each Learner to their own
-- rows. All statements are idempotent; applied by hand on the live project on 2026-11-29.

grant usage on schema public to authenticated;

grant select, insert, update, delete
  on public.card_states, public.review_log, public.xp_events, public.lesson_completions
  to authenticated;

grant execute on function public.save_session(jsonb) to authenticated;
