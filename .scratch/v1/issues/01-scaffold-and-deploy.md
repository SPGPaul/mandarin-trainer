# 01: Scaffold and deploy

**What to build:** An empty but real app: the React + TypeScript + Vite PWA with Tailwind, React Router and the five page routes as placeholders (Home, Lesson, Review, Leaderboard, Settings). It installs to the phone home screen, has Vitest and Playwright wired up, is pushed to the private GitHub repo, and deploys to Cloudflare (Workers static assets) on every push to `main`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

Spec: [Mandarin trip trainer v1](../spec.md)

- [ ] `npm run dev`, `npm test` and `npm run e2e` all work, each with one trivial passing test
- [ ] The app has a web manifest and a service worker, and installs to the home screen on iPhone and Android
- [ ] Pushing to `main` deploys to a `*.pages.dev` URL. HITL: connect the GitHub repo in the Cloudflare dashboard, or deploy from CI with a scoped API token. No card.
- [ ] The repo layout follows the spec: `src/`, `content/`, `audio/`, `scripts/`, `supabase/`
