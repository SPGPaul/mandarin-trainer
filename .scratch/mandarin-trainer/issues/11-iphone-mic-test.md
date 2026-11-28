# Test microphone and speech recognition in an iPhone Home Screen app

Type: task
Status: resolved
Blocked by: —

## Question

Does an iPhone Home Screen web app get microphone access, and what can it do with it? On a real iPhone, run a tiny test page added to the Home Screen and check: (a) `getUserMedia` microphone permission, (b) whether the Web Speech API recognises zh-CN there, (c) whether a WASM recogniser (Vosk small Chinese model) loads and transcribes. Also run (b) on one Android phone. HITL: the agent builds the test page, and a Learner runs the checklist on their phone. Background: [PWA capabilities on iPhone and Android](03-pwa-capabilities.md).

## Comments

- 2026-11-28: The test page is deployed at **https://mic-test-a0q.pages.dev**. Source is on the throwaway branch `task/iphone-mic-test` at `prototypes/iphone-mic-test/`. Test (c) uses Whisper-tiny through transformers.js in place of Vosk: the Vosk Chinese model (42 MB) is over the Pages 25 MiB per-file limit and has no CORS-enabled host. Waiting for the Learners' results.
- Deployment facts for [Tech stack and architecture](08-tech-stack-and-architecture.md):
  - A Cloudflare account now exists, with no card. Wrangler login was scoped to `account:read user:read pages:write`.
  - In wrangler 4.169, `wrangler pages project create` redirects to Workers static assets and needs Workers scopes. The Pages project was therefore created through the REST API (`POST /accounts/{id}/pages/projects`), and `wrangler pages deploy` works after that.
- 2026-11-28, result 1 (colleague, **Windows desktop, Chrome 158, browser tab**, not the target device):
  - Microphone: OK (peak 1.0, so the input was clipping; 48 kHz).
  - Web Speech zh-CN: **error `network`**. Chrome's recognition runs on Google servers, and the network or firewall in use likely blocked it.
  - Whisper-tiny in the browser: loaded in 4.1 s and recognised in 1.9 s, but the transcript was **wrong**: "我先把我放在这里" for 你好，我要茶. Tiny's Mandarin accuracy may be too low for checking answers. A bigger model or a different recogniser would need testing.
  - Still missing: iPhone in Safari, iPhone as a Home Screen app, Android Chrome.
- 2026-11-28, result 2 (**iPhone, iOS 18.7, Safari tab**):
  - Microphone: OK (peak 0.95, 48 kHz).
  - Web Speech zh-CN: **works in a Safari tab**. The transcript was noisy ("你好我想找你好你好这个那个那个"); the developer said 你好，我要茶 (possibly with repeats).
  - Whisper-tiny: loaded in 29.2 s (first time, mobile), recognised in 1.5 s, transcript "你好", so only partly right.
- 2026-11-28, result 3 (**iPhone, Home Screen app**), reported verbally by the developer: test 2 (Web Speech) **always fails** in the Home Screen app. This confirms WebKit bug 225298. JSON not yet pasted; whether mic and Whisper work there is to be confirmed.
- 2026-11-28, result 3 (**iPhone, iOS 18.7, Home Screen app**, JSON):
  - Microphone: OK (peak 1.0).
  - Web Speech: **error `aborted`**.
  - Whisper-tiny: loaded in 0.9 s (model already cached), recognised in 1.6 s, transcript "我", so mostly wrong.

## Answer

Tested on 2026-11-28 with the page at https://mic-test-a0q.pages.dev (source on branch `task/iphone-mic-test`).

| | iPhone Safari tab | **iPhone Home Screen app** | Windows Chrome tab |
|---|---|---|---|
| Microphone (`getUserMedia`) | ✅ | ✅ | ✅ |
| Built-in Web Speech, zh-CN | ✅ works, noisy transcript | ❌ always fails (`aborted`) | ❌ `network` (likely the network/firewall) |
| In-browser WASM recogniser (Whisper-tiny via transformers.js) | ✅ runs: 29 s first load, 1.5 s to recognise | ✅ runs: model stays cached, 1.6 s | ✅ runs |
| Whisper-tiny accuracy on 你好，我要茶 | "你好" only | "我" only | wrong sentence |

- **Conclusion**: in the iPhone Home Screen app (which daily push needs), the microphone works and an in-browser recogniser runs. The built-in Web Speech does **not** work there (this confirms WebKit bug 225298). So speaking Exercises on iPhone would have to use an in-app recogniser, and **Whisper-tiny is not accurate enough** to check Mandarin answers.
- **Not tested**: Android Chrome on a normal network.
