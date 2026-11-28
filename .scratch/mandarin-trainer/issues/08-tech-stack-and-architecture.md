# Tech stack and architecture

Type: grilling
Status: resolved
Blocked by: 03, 04, 05

## Question

Which frontend stack, backend/hosting, and overall architecture (where content, audio, progress and Leaderboard state live; how the app talks to the backend) do we build v1 on, optimised for AI-first development and €0?

## Answer

Resolved by grilling with the developer on 2026-11-28. This builds on [PWA capabilities on iPhone and Android](03-pwa-capabilities.md), [Spaced-repetition algorithm and library](04-spaced-repetition-algorithm.md) and [Free backend and hosting fit](05-free-backend-hosting.md).

- **Frontend**: React + TypeScript + Vite, built as a static single-page app with React Router. It is installable as a PWA (`vite-plugin-pwa`) and styled with Tailwind.
- **Pages**: Home (lesson path by Stage and Unit, today's Review button, Streak), Lesson (Scene → Practice → Role-play), Review, Leaderboard (this week's XP), Profile/Settings (Pinyin-fade override, later the reminder, log out).
- **Login**: username + password only. The Learner never sees an email address or Supabase.
  - The app maps a username to a hidden Supabase Auth identity, `<username>@learners.invalid`.
  - The 3 accounts are created once in the dashboard, with sign-up and email confirmation turned off.
- **Backend**: Supabase Free.
  - Postgres holds the per-Learner state: card state, review log and XP events. Row-level security means each Learner sees only their own rows; the Leaderboard reads through a weekly XP view.
  - Edge Function + Cron is reserved for the daily reminder.
- **Content and audio**: static files in the repo, bundled with the app. Never stored in the database.
- **Scheduling**: `ts-fsrs` runs in the app. State is synced to Supabase.
- **Connectivity**: **online-only**. The app does not need to work offline or from mainland China (this reverses the "may reopen offline" fog). A Lesson's results are written in one batch at the end, retrying if the connection drops.
- **Hosting**: a private GitHub repo, deployed to Cloudflare Pages on every push to `main`.
- **€0 rule**: no payment card on any account (Cloudflare, Supabase, TTS or anything else). Hitting a free-tier limit may stop things working, which is accepted. This rules out the card-requiring TTS options (Google Cloud, Amazon Polly).
- **Repo layout**: `src/` (app), `content/` (CC BY-SA content + attribution), `audio/`, `scripts/` (content and audio generation), `supabase/` (migrations, Edge Function).
- **Testing**: Vitest for core logic (grading, scheduling, XP, the save-at-end batch), built test-first with the `tdd` skill. One Playwright end-to-end check that a Lesson completes.
