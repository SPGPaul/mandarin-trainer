# 02: Username login

**What to build:** A Learner logs in with a username and password and stays logged in. Settings has a log-out button. Under the hood the username maps to a hidden Supabase Auth email, and sign-up and email confirmation are off. Every page except login requires a session.

**Blocked by:** 01 Scaffold and deploy

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] HITL checklist for the developer: create a free Supabase project (no card), disable sign-up and email confirmation, create the 3 users, and put the project URL and anon key into the app's env and the Cloudflare settings
- [x] A wrong password shows an error, and the UI never shows an email address
- [x] The session survives an app restart
- [x] A backend adapter interface exists, with a Supabase implementation and an in-memory fake that the tests use

## Comments

- 2026-11-28: Done, and the developer confirmed that the live login works.
  - **Supabase project** `opxvhsrbpuxfywisnntd` (Frankfurt, Free, no card). Sign-up is disabled (verified: `signup_disabled`), and the 3 users are named `<username>@learners.invalid` and auto-confirmed.
  - **Config**: the public URL and publishable key are committed in `.env`, since the publishable key is safe to ship. Never commit the secret/service_role key. No Cloudflare env vars are needed.
  - **Gotcha**: the users were first created as `@invalid-learner.at` and had to be recreated. Only use the reserved `.invalid` TLD, because a real domain could be registered by someone and receive password-recovery mail. The login form now hints when an email address is typed into the username field.
  - **Tests**: 22 Vitest tests and 3 Playwright tests (log in, reload keeps the session, log out, wrong password, deep link). The e2e build uses `vite --mode e2e` with the fake backend, which is tree-shaken out of production.
