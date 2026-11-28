# Test microphone and speech recognition in an iPhone Home Screen app

Type: task
Status: claimed
Blocked by: —

## Question

Does an iPhone Home Screen web app get microphone access, and what can it do with it? On a real iPhone, run a tiny test page added to the Home Screen and check: (a) `getUserMedia` microphone permission, (b) whether the Web Speech API recognises zh-CN there, (c) whether a WASM recogniser (Vosk small Chinese model) loads and transcribes. Also run (b) on one Android phone. HITL: the agent builds the test page, and a Learner runs the checklist on their phone. Background: [PWA capabilities on iPhone and Android](03-pwa-capabilities.md).

## Comments

- 2026-11-28: The test page is deployed at **https://mic-test-a0q.pages.dev**. Source is on the throwaway branch `task/iphone-mic-test` at `prototypes/iphone-mic-test/`. Test (c) uses Whisper-tiny through transformers.js in place of Vosk: the Vosk Chinese model (42 MB) is over the Pages 25 MiB per-file limit and has no CORS-enabled host. Waiting for the Learners' results.
- Deployment facts for [Tech stack and architecture](08-tech-stack-and-architecture.md):
  - A Cloudflare account now exists, with no card. Wrangler login was scoped to `account:read user:read pages:write`.
  - In wrangler 4.169, `wrangler pages project create` redirects to Workers static assets and needs Workers scopes. The Pages project was therefore created through the REST API (`POST /accounts/{id}/pages/projects`), and `wrangler pages deploy` works after that.
