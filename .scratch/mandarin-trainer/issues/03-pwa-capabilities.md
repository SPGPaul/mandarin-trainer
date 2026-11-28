# PWA capabilities on iPhone and Android

Type: research
Status: resolved
Blocked by: —

## Question

What can an installed PWA actually do in 2026 on iOS Safari and Android Chrome, for our needs: (a) push notifications for a daily study reminder (requirements, reliability, iOS home-screen install), (b) speech recognition of Mandarin (zh-CN) for speaking exercises (Web Speech API support, alternatives that are free), (c) audio playback/caching quirks, (d) install flow. Conclude whether speaking exercises and daily push reminders are feasible at €0.

## Answer

Findings are on the `research/pwa-capabilities` branch in `research/pwa-capabilities.md`.

- **Daily push reminders: feasible at €0.**
  - iPhone (iOS 16.4+): only after the app is added to the Home Screen, and permission must be asked from a tap.
  - Android Chrome: works without installing.
  - There's no way to schedule a notification on the phone itself, so a server-side sender is needed: a Cloudflare Workers Cron or a Supabase Cron job, with self-generated VAPID keys. On iOS every push must show a notification.
- **Speaking: feasible at €0, but not one API on both platforms.**
  - Android Chrome: the built-in speech recognition (Web Speech API) works for zh-CN.
  - iPhone: it's unavailable in Home Screen web apps (WebKit bug 225298, closed "RESOLVED LATER"). That clashes with push, which needs the Home Screen install.
  - Fallbacks: Vosk small Chinese model running in the browser (WASM, 42 MB, offline), sherpa-onnx, or Azure Speech free tier (5 h/month). Azure is the only one that scores pronunciation and tones; plain recognition returns characters only.
- **Audio:** on iOS, sound only plays if started from a tap. Audio served from the offline cache needs partial-content (range request) handling, e.g. Workbox RangeRequestsPlugin, or playback through Web Audio.
- **Install:** iPhone has no install prompt (Share > Add to Home Screen), so the app needs a guide screen before asking for notification permission. Android shows a normal install prompt.
- **Unverified:** microphone access inside an iOS Home Screen app. Test it on a real iPhone.
