# 02: Username login

**What to build:** A Learner logs in with a username and password and stays logged in. Settings has a log-out button. Under the hood the username maps to a hidden Supabase Auth email, and sign-up and email confirmation are off. Every page except login requires a session.

**Blocked by:** 01 Scaffold and deploy

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] HITL checklist for the developer: create a free Supabase project (no card), disable sign-up and email confirmation, create the 3 users, and put the project URL and anon key into the app's env and the Cloudflare settings
- [ ] A wrong password shows an error, and the UI never shows an email address
- [ ] The session survives an app restart
- [ ] A backend adapter interface exists, with a Supabase implementation and an in-memory fake that the tests use
