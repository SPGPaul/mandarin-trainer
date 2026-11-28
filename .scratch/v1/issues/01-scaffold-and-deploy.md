# 01: Scaffold and deploy

**What to build:** An empty but real app: the React + TypeScript + Vite PWA with Tailwind, React Router and the five page routes as placeholders (Home, Lesson, Review, Leaderboard, Settings). It installs to the phone home screen, has Vitest and Playwright wired up, is pushed to the private GitHub repo, and deploys to Cloudflare (Workers static assets) on every push to `main`.

**Blocked by:** None (can start immediately)

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] `npm run dev`, `npm test` and `npm run e2e` all work, each with one trivial passing test
- [x] The app has a web manifest and a service worker, and installs to the home screen on iPhone and Android
- [x] Pushing to `main` deploys to a `*.pages.dev` URL. HITL: connect the GitHub repo in the Cloudflare dashboard, or deploy from CI with a scoped API token. No card.
- [x] The repo layout follows the spec: `src/`, `content/`, `audio/`, `scripts/`, `supabase/`

## Comments

- 2026-11-28: Done.
  - **Live** at https://lutu.fia220266.workers.dev/. It is a Cloudflare Worker with static assets, deployed by Workers Builds on every push to `main`. Checked with curl that `/`, `/settings` (SPA fallback), `/manifest.webmanifest`, `/sw.js` and the icons return 200.
  - **Tests**: GitHub Actions CI runs lint, Vitest (6 tests) and Playwright (2 tests on an iPhone 13 profile) and is green.
  - **Not done yet**: installing the app on a real phone hasn't been checked; the developer should "Add to Home Screen" once.
