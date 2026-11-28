# PWA capabilities on iPhone and Android (late 2026)

Research for ticket `.scratch/mandarin-trainer/issues/03-pwa-capabilities.md`.
Researched 2026-11-28. Platforms: iOS/iPadOS Safari (WebKit, all iOS browsers use it outside special EU builds) and Chrome on Android.

## TL;DR

| Need | iPhone (installed to Home Screen) | Android Chrome | €0? |
|---|---|---|---|
| Daily push reminder | Yes, iOS 16.4+, **only after Add to Home Screen**, permission must be asked from a tap | Yes, works in tab or installed | Yes: a tiny scheduled sender (e.g. Cloudflare Workers Cron, free plan) + VAPID keys you generate yourself |
| zh-CN speech recognition via Web Speech API | **Unreliable/unsupported in Home Screen web apps** (WebKit bug "RESOLVED LATER"); works in Safari tab only, needs Siri enabled | Yes (`webkitSpeechRecognition`/`SpeechRecognition`, server-based, zh-CN available) | Yes on Android; on iOS need a fallback |
| Free fallback ASR | On-device WASM (Vosk small-cn 42 MB, sherpa-onnx zh models) or Azure Speech F0 (5 h/month, has zh-CN pronunciation assessment) | same | Yes, with caveats |
| Audio playback/caching | Must start sound from a user gesture; cached media needs range-request handling | same caveat for cache | Yes |
| Install | Manual: Share > Add to Home Screen (no prompt) | Install prompt / `beforeinstallprompt`, WebAPK | Yes |

**Conclusion:** Daily push reminders are feasible at €0 on both platforms (iPhone users must install to Home Screen first). Speaking exercises are feasible at €0 but **not via one API on both platforms**: use Web Speech on Android, and on iOS either an on-device WASM model or a free cloud tier. Design speaking exercises as "recognise the words / characters" checks, not true tone/pronunciation scoring, unless the Azure free tier is used. Plan an early on-device spike on a real iPhone.

---

## (a) Push notifications for a daily reminder

### Requirements on iOS
- Web Push is available from **iOS/iPadOS 16.4**, and **only for web apps added to the Home Screen** whose manifest `display` is `standalone` or `fullscreen`. Permission may only be requested "in response to direct user interaction, such as a subscribe button". It uses standard Push API + Notifications API + Service Workers and Apple Push Notification service; **no Apple Developer Program membership is needed**; your server must be allowed to reach `*.push.apple.com`. — https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/
- MDN compat: `PushManager` Safari iOS 16.4, "Notifications are supported in web apps saved to the home screen." — https://github.com/mdn/browser-compat-data/blob/main/api/PushManager.json
- iOS 18.4 adds **Declarative Web Push** (push payload describes the notification; works even if the service worker fails). In classic Web Push, failing to show a user-visible notification can cause WebKit to "revoke its push subscription"; declarative push has "no penalty". Sending still uses an application server key and works "exactly as before". — https://webkit.org/blog/16535/meet-declarative-web-push/
- EU (Germany): Apple briefly removed Home Screen web apps in the EU in the iOS 17.4 betas (DMA) and reversed this on 2024-03-01; they continue to work. — https://www.macrumors.com/2024/03/01/apple-walks-back-decision-to-disable-eu-web-apps/

### Requirements on Android Chrome
- Push API supported since Chrome 42 (mirrored to Android); works in a normal tab or installed app. — https://github.com/mdn/browser-compat-data/blob/main/api/PushManager.json

### A push server is required (no local scheduling)
- There is no web API to schedule a local notification. Chrome's **Notification Triggers** experiment "has ended" and never shipped. — https://developer.chrome.com/docs/web-platform/notification-triggers
- `periodicSync` is Chrome-only and not in Safari (and Chrome throttles it by site engagement), so it can't be the reminder mechanism. — https://github.com/mdn/browser-compat-data/blob/main/api/ServiceWorkerRegistration.json
- Therefore something must **send** a push at the reminder time. This needs VAPID (RFC 8292 — https://datatracker.ietf.org/doc/html/rfc8292): a key pair you generate yourself, no account or cost.

### Free sending options
- **Cloudflare Workers Free plan**: 100,000 requests/day, **5 Cron Triggers per account**, 10 ms CPU per cron invocation, 50 subrequests per invocation. — https://developers.cloudflare.com/workers/platform/limits/ . For 3 users a cron every 15–60 min that sends pushes to anyone whose reminder time falls in that window is well within limits. The standard `web-push` npm package is Node-only; use a Web Crypto based library such as `@pushforge/builder` (README lists Cloudflare Workers as supported — https://github.com/draphy/pushforge). Subscriptions can be stored in Workers KV/D1 free tier (or whatever backend ticket picks).
- **GitHub Actions scheduled workflow** (alternative): minimum interval 5 min, "can be delayed during periods of high loads", and in public repos scheduled workflows are "automatically disabled when no repository activity has occurred in 60 days". — https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule . Acceptable for a reminder but less reliable than Workers Cron.

### Reliability notes
- Delivery is best-effort through APNs / FCM; a daily reminder tolerates minutes of delay.
- On iOS, always show a notification for each push (or use Declarative Web Push) to avoid subscription revocation (source above).
- Handle `410 Gone` from the push endpoint by deleting the subscription (subscriptions expire / users uninstall).

## (b) Mandarin (zh-CN) speech recognition

### Web Speech API status
- **Chrome (desktop & Android)**: `webkitSpeechRecognition` since 33, unprefixed `SpeechRecognition` since 139. On-device mode (`processLocally`, `SpeechRecognition.available()/install()`) shipped in Chrome 139 **desktop only — MDN marks it not supported on Chrome Android**. — https://github.com/mdn/browser-compat-data/blob/main/api/SpeechRecognition.json
- Default behaviour: "On some browsers, speech recognition uses a server-based recognition engine by default. Your audio is sent to a web service … won't work offline unless you require on-device recognition using `processLocally`." — https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition . On Android this is free to the developer; `lang = "zh-CN"` is set via the `lang` property (same MDN page). Privacy: audio goes to Google.
- **Safari iOS**: prefixed `webkitSpeechRecognition` since 14.5, partial; caniuse: "Siri needs to be enabled. Not available in SafariViewController" — https://caniuse.com/speech-recognition (data: https://github.com/Fyrd/caniuse/blob/main/features-json/speech-recognition.json). No `processLocally` in Safari (MDN BCD above).
- **Home Screen web apps on iOS**: WebKit engineer, bug 225298: "SpeechRecognition API is not available in SafariViewController and web apps added to Home Screen for now." The bug is **RESOLVED LATER**, last activity 2025-03-01 with no fix. — https://bugs.webkit.org/show_bug.cgi?id=225298 . Developer reports match (works in Safari, fails after Add to Home Screen) — https://developer.apple.com/forums/thread/748048 . One secondary site claims it now works in iOS PWAs (https://whatpwacando.today/speech-recognition) but contradicts itself; **treat as unverified, test on a real iPhone**. Feature detection is not enough: the constructor can exist and still fail.
- Conflict to note: iOS push **requires** Home Screen install, while Web Speech is **not supported** in Home Screen mode. The iPhone users can't rely on both from the same installed app.

### Free alternatives (both platforms)
- **Vosk (WASM via vosk-browser)**: `vosk-model-small-cn-0.22`, **42 MB, Apache 2.0**, "lightweight model for Android and Raspberry Pi". — https://alphacephei.com/vosk/models . Download once, cache, runs fully on-device, offline. Can be constrained to a small vocabulary/grammar, which suits "say this sentence" exercises.
- **sherpa-onnx WebAssembly**: real-time ASR in WASM, with Chinese+English Zipformer/Paraformer browser demos on Hugging Face Spaces. — https://k2-fsa.github.io/sherpa/onnx/wasm/index.html
- Whisper-class models in the browser are possible but large/slow on phones; not recommended for v1.
- **Azure AI Speech Free (F0)**: 5 audio hours/month real-time speech-to-text — https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/ ; **pronunciation assessment supports zh-CN** (one of 33 locales, scores accuracy/fluency/miscues) — https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=pronunciation-assessment . Billed "as standard Speech to Text"; whether it draws from the free hours is not stated explicitly. Needs a key kept server-side (token exchange via the same free Worker) and an Azure account (credit card on signup). 3 users × a few minutes/day stays under 5 h/month, but this adds an external dependency.
- Limitation of all plain ASR: it returns characters, not tone judgements; a learner with wrong tones may still be recognised correctly. Real tone feedback needs pronunciation assessment (Azure) or a custom approach.

### Microphone & audio capture
- `getUserMedia` (needed for WASM/Azure routes) is expected to work in iOS Home Screen web apps, but this was not confirmed from a primary source here; verify the microphone permission prompt on-device during the spike.

## (c) Audio playback and caching quirks
- iOS: media with sound needs a user gesture; `play()` must result directly from a `touchend`/`click`/`keydown` handler and otherwise returns a rejected promise. — https://webkit.org/blog/6784/new-video-policies-for-ios/ . Design: every audio playback is triggered by a tap (or unlock one `AudioContext` on the first tap and reuse it).
- `navigator.audioSession` (Safari 16.4+, iOS mirrors) lets you set the session type (e.g. `"playback"`) which affects behaviour with the ringer/silent switch. — https://github.com/mdn/browser-compat-data/blob/main/api/AudioSession.json , spec https://w3c.github.io/audio-session/
- Cached media from a service worker: media elements send `Range` requests, runtime caching of streamed (206) audio doesn't work, so **precache** audio and serve with range support (Workbox `RangeRequestsPlugin`, `crossorigin="anonymous"`). — https://developer.chrome.com/docs/workbox/serving-cached-audio-and-video . Simpler alternative for short clips: fetch the file as ArrayBuffer and play via Web Audio (`decodeAudioData`), sidestepping range requests.
- Storage: Safari 17+ gives an origin up to 15–60% of disk depending on app type; standalone web apps get browser-app quotas; eviction is LRU per origin unless persistent; `navigator.storage.persist()` is granted by heuristics including Home Screen use. — https://webkit.org/blog/14403/updates-to-storage-policy/
- Safari's 7-day ITP deletion of script-writable storage (incl. Cache/Service Worker data) does not hit Home Screen apps the same way: they "have their own counter of days of use … We do not expect the first-party in such a web application to have its website data deleted." — https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/ . Still: keep progress synced server-side, not only in IndexedDB.
- Anecdotal: video playback bug in Home Screen apps on iOS 26.0.1 — https://developer.apple.com/forums/thread/793367 (test audio on current iOS).

## (d) Install flow
- **iOS**: no install prompt; user must use Share > Add to Home Screen; set `apple-touch-icon`; only `standalone` is honoured (fullscreen → standalone, minimal-ui → bookmark). — https://web.dev/learn/pwa/installation . Since iOS 26 any site added from Safari opens as a web app by default (user can turn off "Open as Web App"). — https://webkit.org/blog/17333/webkit-features-in-safari-26-0/ . The app needs an in-app "how to install" screen for iPhone users, shown before asking for notification permission.
- **Android Chrome**: installability check on manifest, install menu/mini-infobar or an in-app button via the install prompt; on devices with Google Mobile Services Chrome mints a **WebAPK** (launcher icon, appears in Settings > Apps). — https://web.dev/learn/pwa/installation

## Recommendations for the build
1. Push: VAPID keys + Cloudflare Worker with one cron trigger + Web Crypto push library + KV for subscriptions. iPhone onboarding: install first, then "Enable reminders" button.
2. Speaking: abstract a `SpeechRecognizer` interface. Implementation A: Web Speech (`zh-CN`) where it actually works (Android, iOS Safari tab). Implementation B: Vosk small-cn WASM (lazy-downloaded, cached, 42 MB) for iOS Home Screen. Optional C: Azure F0 pronunciation assessment for real tone/pronunciation scores.
3. Make speaking exercises skippable ("can't speak now"), as Duolingo does, so failures never block progress.
4. Run a one-day spike on a real iPhone (installed) and Android phone: push receipt, Web Speech in standalone, Vosk load time/accuracy, audio playback from cache.
