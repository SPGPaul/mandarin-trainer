# Free backend and hosting fit

Type: research
Status: resolved
Blocked by: —

## Question

Which free backend + hosting setup fits three Learners with accounts, progress sync and a weekly Leaderboard, at €0? Assess Supabase free tier (limits, project pausing after inactivity, auth options, reachability from mainland China) and at least two alternatives (e.g. Cloudflare Pages + D1/Workers, PocketBase on a free VM, Appwrite). Also: where to host the static PWA and audio files, and any limits on storage/bandwidth for a few thousand audio clips.

## Answer

Findings: branch `research/free-backend-hosting`, file `research/free-backend-hosting.md`.

- **Recommendation**: Supabase Free for auth, progress, the Leaderboard (a SQL view) and the daily reminder job (Supabase Cron calling an Edge Function). Cloudflare Pages hosts the static PWA and audio.
- **Supabase Free limits**: 500 MB database, 1 GB storage, 5 GB egress, 500k Edge Function calls. A project pauses after 1 week of inactivity; restoring it is one click and possible for a year. The 3 accounts are created in the dashboard with sign-up turned off.
- **Audio**: a few thousand clips come to about 30–100 MB. Cloudflare Pages allows 20,000 files of up to 25 MiB each.
- **China caveat (unverified)**: no primary source confirms `*.supabase.co` is reachable from the mainland. Cloudflare says `pages.dev` is "not available in Mainland China". Android web push goes through Google's FCM, which is likely blocked there; iOS uses Apple's push service, which probably works. Researcher advises precaching audio, queueing progress for later sync, a VPN as fallback, and testing before the trip.
- **Alternatives considered**: all-Cloudflare (Workers + D1): never pauses, but no built-in auth and needs a paid custom domain. PocketBase on an Oracle Always Free VM: pre-1.0, and Oracle reclaims idle VMs. Appwrite: no advantage here. Firebase: ruled out, blocked in China.
