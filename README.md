# 旅途 Lǚtú

A small, free Mandarin trainer that three German-speaking colleagues use to prepare for a trip to China. It's an installable web app (PWA).

- Planning: [`.scratch/mandarin-trainer/map.md`](.scratch/mandarin-trainer/map.md) holds the decisions, and [`.scratch/v1/spec.md`](.scratch/v1/spec.md) the v1 spec. Build tickets are in `.scratch/v1/issues/`.
- Vocabulary: [`GLOSSARY.md`](GLOSSARY.md)

## Development

```sh
npm install
npm run dev        # local dev server
npm test           # unit tests (Vitest)
npm run e2e        # browser tests (Playwright; first run `npx playwright install chromium`)
npm run build      # production build into dist/
```

## Layout

| Folder | Contents |
|---|---|
| `src/` | The app (React + TypeScript + Vite, Tailwind, React Router) |
| `content/` | Course content as YAML (licensed CC BY-SA 4.0) |
| `audio/` | Generated audio clips |
| `scripts/` | Content and audio tools |
| `supabase/` | Database migrations |
| `e2e/` | Playwright tests |

## Rules

- **€0**: no payment card on any account (Cloudflare, Supabase, …). Hitting a free limit is acceptable.
- Every push to `main` deploys to Cloudflare (Workers static assets, configured in `wrangler.jsonc`).
