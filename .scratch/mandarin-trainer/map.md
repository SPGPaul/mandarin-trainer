# Mandarin trip trainer

Label: wayfinder:map

## Destination

A build-ready spec for v1 of a free, Duolingo-style PWA in which three German-speaking colleagues learn mainland Mandarin to a Trip-ready level, ready to implement in follow-up sessions. When every decision below is made, the map is done.

## Notes

- **2026-11-28: building v1 has started.** The destination has been reached for v1. The spec is [Mandarin trip trainer v1](../v1/spec.md), with build tickets in `../v1/issues/`. The open tickets below (Daily reminder behaviour, Speaking Exercises in v1, and Test sherpa-onnx recognisers on an iPhone Home Screen app) and the remaining fog are **post-v1** work on this map.

- **Domain**: language learning, German → Standard Mandarin (mainland), Simplified characters with Pinyin. Vocabulary lives in [GLOSSARY.md](../../GLOSSARY.md); use its terms.
- **Skills**: every grilling session calls `grilling` + `domain-modeling`; prototype tickets call `prototype`; research tickets call `research`.
- **Standing decisions** (from charting, 2026-11-28):
  - Learners: exactly 3 fixed people, no public sign-up. Mobile-first PWA.
  - Running cost: €0, with **no payment card on any account**. Hitting a free limit and having things stop is accepted.
  - Course is organised as trip-scenario **Units**; HSK lists only check vocabulary coverage.
  - Target level: between survival phrases and HSK 3. Listening and speaking first, characters second.
  - v1 Exercises: listen and pick the meaning, sentence tiles (both directions), match pairs, tone drills. Speaking is pending research.
  - Characters are shown with Pinyin above them; a Learner can fade Pinyin out per word. No handwriting.
  - A daily spaced-repetition **Review queue** is core. The Learner wants a push reminder so they don't miss a day.
  - Motivation: XP, Streak and a weekly Leaderboard only.
  - Progress syncs through a small backend. The app is online-only: it doesn't need to work offline or from mainland China (confirmed in [Tech stack and architecture](issues/08-tech-stack-and-architecture.md)).
  - Audio is pre-generated once by a TTS and shipped as files, not produced by the phone's built-in voice.
  - Content lives as files in the repo: AI-drafted from open sources, reviewed by a human through git.
  - Development is AI-first, so prefer mainstream, well-documented tech. The developer has no stack preference.
- **Tracker**: local markdown. Tickets are in `issues/`, research findings go on `research/<name>` branches.

## Decisions so far

<!-- one line per resolved ticket: [title](issues/NN-slug.md): gist -->

- [Free backend and hosting fit](issues/05-free-backend-hosting.md): Supabase Free (auth, sync, Leaderboard, daily cron) + Cloudflare Pages for the PWA and audio; reachability from mainland China is unverified.
- [PWA capabilities on iPhone and Android](issues/03-pwa-capabilities.md): daily push is feasible at €0 (iPhone needs the Home Screen install and a server cron sender); speaking works via Web Speech on Android but not in iPhone Home Screen apps, so it needs a WASM or Azure fallback.
- [Spaced-repetition algorithm and library](issues/04-spaced-repetition-algorithm.md): FSRS via `ts-fsrs` (pinned to FSRS-6), graded automatically from Exercise results (Again/Hard/Good), with the review log kept.
- [Open German–Mandarin content sources](issues/01-open-content-sources.md): AI drafts built on HSK 3.0 levels 1–3 (vocabulary budget), HanDeDict (German), CC-CEDICT (Pinyin cross-check), Tatoeba (example sentences) and Wikivoyage phrasebooks (coverage checklists); no Anki import; content licensed CC BY-SA 4.0.
- [Free Mandarin TTS for pre-generated audio](issues/02-free-mandarin-tts.md): Google Cloud TTS free tier (Chirp 3 HD for words and sentences, WaveNet with pinyin markup for tone syllables), Amazon Polly as fallback. *Superseded in part*: both need a payment card, so the voice choice moved to the no-card listening test.
- [Unit list and vocabulary budget](issues/06-unit-list-and-vocab-budget.md): tourism; about 800 Words and 250 Phrases over two Stages (Survival by month 6, Conversation by month 13, then review only); 10 scenario Units starting with Pinyin & tones, plus Small talk and Signs & menus in Stage 2; reading, listening and speaking only.
- [What one Lesson looks like](issues/07-lesson-anatomy.md): scene first (a Scene with tap-to-open teaching cards, then 10–15 Exercises drawn from it, missed ones back once, ending in a Role-play); about 5–8 minutes; Pinyin fades automatically.
- [Tech stack and architecture](issues/08-tech-stack-and-architecture.md): React + TypeScript + Vite PWA; username login over hidden Supabase Auth; Supabase Free holds per-Learner state; static content and audio on Cloudflare Pages; online-only (no China or offline needs); no payment card anywhere.
- [XP, Streak and Leaderboard rules](issues/10-xp-streak-leaderboard-rules.md): Lesson 10 XP (+5 if no mistakes, 5 for a redo), 1 XP per reviewed item; a Studied day needs at least 10 XP; Berlin time with a 04:00 cutoff; one automatic Streak freeze per week; the weekly Leaderboard crowns last week's winner.
- [Test microphone and speech recognition in an iPhone Home Screen app](issues/11-iphone-mic-test.md): in the iPhone Home Screen app the microphone and an in-browser recogniser work, but built-in Web Speech fails; Whisper-tiny is too inaccurate for Mandarin.
- [TTS listening test](issues/14-tts-listening-test.md): a blind vote chose Kokoro v1.0 voice `zm_yunxi` (Apache-2.0, runs on CPU, tones forceable through phoneme input); edge-tts rejected for its terms.
- [Accurate free in-browser Mandarin speech recognition](issues/15-accurate-in-browser-mandarin-asr.md): sherpa-onnx WASM, with a 13 MB keyword spotter for pass/fail and a 60 MiB Zipformer-CTC for "we heard …" feedback; Whisper is out; needs an iPhone test before deciding.
- [Content schema and generation pipeline](issues/09-content-schema-and-pipeline.md): YAML Item registry plus per-Lesson files compiled to JSON; Exercises generated by the app; Claude drafts in Claude Code sessions (€0); automated dictionary and Pinyin checks plus git review; Kokoro MP3 audio committed to the repo; sandhi rules for Pinyin and tone drills.

## Not yet specified

- **Character progression**: Pinyin fades automatically per item ([What one Lesson looks like](issues/07-lesson-anatomy.md)), and Stage 2 adds Signs & menus. Still open: whether character-only Exercises (no Pinyin, no audio) exist outside that Unit.
- **Deployment and backups**: how v1 gets shipped and progress data protected.

## Out of scope

- Human or second-AI review of the Chinese, and in-app error reports: the developer chose automated checks only ([Content schema and generation pipeline](issues/09-content-schema-and-pipeline.md)).

- Public sign-up, more than the three Learners, monetisation.
- Languages other than German → Mandarin.
- Handwriting and stroke-order practice, and typing characters: only reading, listening and speaking are trained (see [Unit list and vocabulary budget](issues/06-unit-list-and-vocab-budget.md)).
- Explicit grammar teaching (grammar Units, rule explanations): grammar is picked up implicitly through Phrases.
- Hearts/lives or other friction mechanics.
- Duolingo's name, owl, art or look. We borrow mechanics only.
