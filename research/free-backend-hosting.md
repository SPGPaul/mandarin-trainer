# Free backend and hosting fit

Ticket: `.scratch/mandarin-trainer/issues/05-free-backend-hosting.md`
Researched: 2026-11-28. Free tiers change often; re-check the linked pages before building.

## Question

Which €0 backend + hosting setup fits three fixed Learners: login for 3 accounts, progress sync across devices, weekly XP Leaderboard, maybe a daily web-push reminder, and hosting of a static PWA plus a few thousand pre-generated audio clips? Must also be usable during a trip to mainland China.

## Answer in brief

**Recommended: Supabase Free (Auth + Postgres + Cron + one Edge Function) for the backend, and Cloudflare Pages for the static PWA and audio, with the app built offline-first so China reachability only matters for sync.**

- Load is trivial: 3 users, a few KB of progress rows, a leaderboard query. Every option below is orders of magnitude inside its free limits.
- Audio volume: a few thousand short clips at roughly 10-30 KB each (short Opus/MP3) is roughly 30-100 MB. That fits every host listed; the binding limit is file count (20,000 on Cloudflare), not bytes.
- The real risks are (1) Supabase pausing after a week of inactivity and (2) mainland-China reachability, which **no primary source confirms for any of these providers**. Mitigate both by design rather than by provider choice (see "China" and "Design consequences").

## Supabase Free

| Item | Free limit | Source |
|---|---|---|
| Database | 500 MB per project | [pricing](https://supabase.com/pricing) |
| File storage | 1 GB; max 50 MB per file | [pricing](https://supabase.com/pricing), [file limits](https://supabase.com/docs/guides/storage/uploads/file-limits) |
| Egress | 5 GB + 5 GB cached | [pricing](https://supabase.com/pricing) |
| Auth | 50,000 MAU | [pricing](https://supabase.com/pricing) |
| Edge Functions | 500,000 invocations | [pricing](https://supabase.com/pricing) |
| Projects | 2 active | [pricing](https://supabase.com/pricing) |
| Pausing | "Free projects are paused after 1 week of inactivity." | [pricing](https://supabase.com/pricing) |

- **Pausing / restore:** paused projects can be restored with one click from Studio within a 1-year window; afterwards you can only download the backup and Storage objects ([upgrading docs](https://supabase.com/docs/guides/platform/upgrading)). Paused projects are not charged ([billing FAQ](https://supabase.com/docs/guides/platform/billing-faq)). The docs do not define exactly what counts as "activity"; three daily users should keep it awake, but a shared holiday break of 7+ days could pause it. Restoring is a manual click, not data loss.
- **Auth options:** password, magic link, OTP, OAuth (Apple, Google, GitHub, ~15 more), SSO, phone ([auth docs](https://supabase.com/docs/guides/auth)). For 3 fixed accounts: create them in the dashboard and turn off "Allow new users to sign up" ("If this config is disabled, only existing users can sign in.") ([general configuration](https://supabase.com/docs/guides/auth/general-configuration)). Use email + password; magic links depend on email delivery and opening the link on the same device, which is awkward for a PWA.
- **Scheduled job:** Supabase Cron (pg_cron) jobs can run SQL or "make an HTTP request, such as invoking a Supabase Edge Function"; schedules from every second to yearly ([cron docs](https://supabase.com/docs/guides/cron)). A daily job calling an Edge Function that sends Web Push is the natural reminder path. The cron page does not state plan availability; pg_cron is a standard Postgres extension on all projects, but confirm in the dashboard.
- **Leaderboard:** a SQL view summing XP events for the current ISO week covers it; no extra service.
- **China:** Supabase's own post on regional blocks names the UAE, Yemen and India (2025-26); **China is not mentioned** ([Supabase blog](https://supabase.com/blog/navigating-regional-network-blocks)). Workarounds Supabase cites: proxy/custom domains, VPNs. I found no primary source saying `*.supabase.co` is reachable *or* blocked from mainland China, so the developer's belief is unverified. Expect added latency at minimum (no in-country infrastructure).

## Alternative A: Cloudflare Pages + Workers + D1 (all-Cloudflare)

| Item | Free limit | Source |
|---|---|---|
| Workers requests | 100,000/day; 10 ms CPU per request and per cron run | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) |
| Cron Triggers | 5 per account, UTC schedules | [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [cron triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) |
| D1 (SQLite) | 5 M rows read/day, 100k rows written/day, 5 GB storage, 10 DBs | [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) |
| Pages | 500 builds/month, 20,000 files/site, 25 MiB/file; no bandwidth cap stated | [Pages limits](https://developers.cloudflare.com/pages/platform/limits/) |
| R2 (if audio outgrows Pages) | 10 GB-month, 1 M Class A / 10 M Class B ops, free egress | [R2 pricing](https://developers.cloudflare.com/r2/pricing/) |

- **Pros:** no inactivity pausing; app, API and audio can sit on one origin; cron is first-class.
- **Cons:** no built-in auth. With 3 fixed users you would hand-roll it (hashed passwords in D1 + signed session cookie/JWT in a Worker) - small but security-sensitive code you own. 10 ms CPU is enough for password verification with WebCrypto PBKDF2 at modest iterations and for VAPID signing, but it is tight; verify.
- **China:** Cloudflare's docs say "Pages is not available in Mainland China due to pages.dev certificate not residing within Mainland China" ([China Network FAQ](https://developers.cloudflare.com/china-network/faq/)); the fetched FAQ does not say whether its China Network product is available on free plans (it is generally sold to enterprise customers; unverified). Community reports say `workers.dev` is SNI-blocked ([GDIndex issue](https://www.github.com/maple3142/GDIndex/issues/206), secondary). A custom domain (not free: roughly €1-10/year) is the usual workaround, with no guarantee.

## Alternative B: PocketBase on an Oracle Cloud Always Free VM

- **PocketBase:** single binary with embedded SQLite, built-in auth, realtime, file storage, admin UI; docs list job scheduling for Go/JS. It is pre-1.0 (v0.42.x): "full backward compatibility is not guaranteed before reaching v1.0.0" and "NOT recommended for production critical applications yet" ([PocketBase docs](https://pocketbase.io/docs/)).
- **Oracle Always Free:** Ampere A1 up to 2 OCPU / 12 GB RAM equivalent, or two E2.1.Micro (1/8 OCPU, 1 GB) VMs, 10 TB/month outbound ([Oracle Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm)). **Caveat:** "Idle Always Free compute instances may be reclaimed" when, over 7 days, p95 CPU < 20%, network < 20% and (A1) memory < 20% (same page) - a 3-user app will look idle. Reclamation is worse than Supabase pausing.
- **Pros:** everything (app, audio, API, cron, auth) in one box; full control.
- **Cons:** you run the server (TLS, updates, backups); sign-up needs a credit card; idle reclamation risk; still needs a domain for TLS (or a free subdomain service). China reachability depends on the chosen Oracle region and is unverified.

## Alternative C: Appwrite Cloud / Firebase (brief)

- **Appwrite Cloud Free:** "Free organizations are 100% free"; on hitting a limit "Your project will freeze" ([Appwrite pricing](https://appwrite.io/pricing)). The exact free numbers were not in the fetched page; functionally similar to Supabase (auth, DB, storage, functions, scheduled functions). No advantage for this project and no China evidence.
- **Firebase:** depends on `*.googleapis.com` and `gstatic.com` (SDK, Auth identity toolkit, Firestore). Developer reports on the official firebase-talk group describe Auth/Firestore failing from China ([firebase-talk 1](https://groups.google.com/g/firebase-talk/c/mkyeTKU839Q), [firebase-talk 2](https://groups.google.com/g/firebase-talk/c/UuOdD-cpuQk)). Google services being blocked in mainland China is long-standing. **Rule out.**

## Static PWA + audio hosting

- **Cloudflare Pages** (recommended): 20,000 files, 25 MiB per file, no stated bandwidth cap ([Pages limits](https://developers.cloudflare.com/pages/platform/limits/)). A few thousand clips plus the app shell fits; bundle clips into fewer files (e.g. per-lesson packs) if the count approaches 20k.
- **Supabase Storage** is a poor fit for audio: 1 GB storage and 5 GB/month egress ([pricing](https://supabase.com/pricing)) would be fine in bytes, but it spends the backend's egress budget for nothing.
- **Vercel** is equivalent; it states `.vercel.app` "can load slowly or fail to load" from China, blocking "applies per domain, can differ between internet service providers, and can change without notice", and recommends a custom domain and self-hosting third-party assets ([Vercel KB](https://vercel.com/kb/guide/accessing-vercel-hosted-sites-from-mainland-china)). The same advice applies to every foreign host.

## Web push reminder - China caveat

- Chrome delivers Web Push via FCM ([Chrome developer blog](https://developer.chrome.com/blog/push-notifications-on-the-open-web)); FCM is reported unavailable in mainland China ([Pushy support](https://support.pushy.me/hc/en-us/articles/360043422932), vendor source). Expect **Android/Chrome reminders not to arrive during the trip** unless on a VPN. iOS home-screen PWAs use Apple's push service, which is generally not blocked, but this is unverified.
- Treat the push reminder as a nice-to-have; add an in-app "streak at risk" banner as the fallback.

## Design consequences (provider-independent)

1. **Offline-first:** service worker precaches the app shell and *all* audio before the trip; progress is written locally (IndexedDB) and synced via an outbox when the backend is reachable. Then a blocked or slow backend only delays leaderboard updates.
2. **Self-host everything:** no Google Fonts, no third-party CDNs/analytics in the PWA (per Vercel's China guidance above).
3. **Test before travelling:** have someone in mainland China (or a China-located test service) load the Pages URL and call the Supabase REST endpoint. Keep a VPN as fallback.
4. **Pausing:** the daily push cron alone may not count as activity; if a team-wide break >7 days is likely, a manual restore click is the accepted cost.

## Recommendation

Supabase Free for auth (3 dashboard-created users, sign-ups disabled), Postgres (progress + weekly XP view) and Cron -> Edge Function for Web Push; Cloudflare Pages for the PWA and audio. It is the only option giving real auth, a database and scheduling at €0 with no server to run and no hand-rolled auth. Choose all-Cloudflare (Pages + Workers + D1) instead if you are willing to buy a cheap custom domain and write ~100 lines of auth, since it removes pausing and puts everything behind one domain. Rule out Firebase for China. In every case, China reachability is unverified and must be designed around (offline-first) and tested.
