# Spec: Mandarin trip trainer v1

Status: ready-for-agent

Source: the wayfinder map [Mandarin trip trainer](../mandarin-trainer/map.md). Each decision below links to the ticket that holds its detail. Vocabulary follows [GLOSSARY.md](../../GLOSSARY.md).

## Problem Statement

Three German-speaking colleagues are going on a tourist trip to mainland China in about 18 months, and they want to understand and speak everyday Mandarin by then: greet people, order food, pay, take a taxi, check into a hotel, read basic signs. Existing apps either cost money or don't teach for German speakers and this trip. They want a small, free app for just the three of them: daily, game-like and focused on the trip. It must cost €0 to run, with no payment card on any account.

## Solution

An installable phone web app (PWA) that each of the three Learners logs into with a username and password. The Course has two Stages of trip-scenario Units:
- **Stage 1 (Survival)**: Unit 0 Pinyin & tones, then Hello & about me, Numbers & prices, Time & dates, Food & drink, Shopping & paying, Getting around, Hotel, Sightseeing, Help & health.
- **Stage 2 (Conversation)**: the same scenarios in more depth, plus Small talk and Signs & menus.

Every Lesson works the same way. It opens with a short Scene, a dialogue the Learner taps through to hear each line and see its German, where tapping a new item opens a teaching card. Then come 10–15 automatically generated Exercises drawn from that Scene: listen and pick, tone drills, sentence tiles both ways, and match pairs. Missed Exercises come back once. The Lesson ends with a Role-play in which the Learner answers the other speaker's lines.

Every Item practised feeds a daily spaced-repetition Review queue. XP, a Streak with a weekly freeze, and a weekly Leaderboard keep the three of them going. All audio is natural Mandarin generated ahead of time. Pinyin is shown above characters and fades automatically once an Item is known well.

## User Stories

### Access
1. As a Learner, I want to log in with only a username and password, so that I never deal with email or a backend account.
2. As a Learner, I want to stay logged in on my phone, so that opening the app takes me straight to my study.
3. As a Learner, I want to log out from settings, so that I can hand my phone to someone.
4. As the developer, I want there to be no sign-up, so that only the three of us can use the app.
5. As a Learner, I want to install the app on my phone's home screen, so that it opens like a normal app.
6. As an iPhone Learner, I want a short guide to "Add to Home Screen", so that I can install it even though iOS shows no install prompt.

### Lesson path
7. As a Learner, I want Home to show the lesson path grouped by Stage and Unit, so that I always know what's next.
8. As a Learner, I want finished Lessons marked, and the next Lesson highlighted, so that I can see progress at a glance.
9. As a Learner, I want to open any Lesson I have already finished, so that I can redo it.
10. As a Learner, I want Lessons ordered so that the next one unlocks when I finish the previous one, so that I'm not overwhelmed.

### Lesson flow
11. As a Learner, I want each Lesson to begin with a Scene in a trip situation, so that I meet new Words and Phrases in context.
12. As a Learner, I want to tap a Scene line to hear it and reveal its German, so that I understand the dialogue at my own pace.
13. As a Learner, I want new Items in the Scene highlighted, so that I know what this Lesson teaches.
14. As a Learner, I want to tap a highlighted Item to see a teaching card (characters, Pinyin, German, audio), so that I can study it closely.
15. As a Learner, I want 10–15 Exercises drawn from the Scene after it, so that I practise exactly what I just heard.
16. As a Learner, I want "listen and pick the meaning" Exercises, so that I train listening.
17. As a Learner, I want tone drills, where I hear a syllable and pick its tone, so that I learn to hear the four tones.
18. As a Learner, I want to build a Chinese sentence from tiles given the German, so that I learn word order.
19. As a Learner, I want to build the German meaning from tiles given Chinese audio and text, so that I train reading and listening.
20. As a Learner, I want to match pairs of characters and German, so that I consolidate new Items quickly.
21. As a Learner, I want a "Check" button and clear right or wrong feedback with the correct solution, so that I learn from mistakes.
22. As a Learner, I want Exercises I got wrong to come back once before the Role-play, so that mistakes get a second chance.
23. As a Learner, I want to end the Lesson with a Role-play where I answer the other speaker, so that I rehearse the real situation.
24. As a Learner, I want a progress bar during the Lesson, so that I know how much is left.
25. As a Learner, I want a Lesson to take about 5–8 minutes, so that it fits a 15-minute daily habit with reviews.
26. As a Learner, I want an end screen that shows my XP and how each Item went, so that I see what will come back for review.
27. As a Learner, I want to quit a Lesson midway without breaking anything, so that interruptions are harmless.

### Pinyin & tones
28. As a Learner, I want Pinyin shown above characters, so that I can read everything from day one.
29. As a Learner, I want Pinyin to fade automatically once I reliably know an Item, so that I move toward reading characters.
30. As a Learner, I want to tap faded Pinyin to reveal it, so that I'm never stuck. Using it counts as a hint.
31. As a Learner, I want a settings switch that turns automatic fading off, so that I control it.
32. As a Learner, I want Pinyin to show the spoken tone for 不 and 一 (bú, yí), so that the text matches what I hear.
33. As a Learner, I want a short hint the first time two third tones meet (你好), so that I understand why the audio differs from the Pinyin.
34. As a Learner, I want Unit 0 to teach the tones and difficult sounds with tone Lessons that have no Scene, so that I build a pronunciation base first.

### Review queue
35. As a Learner, I want a daily Review queue of the Items due today, so that I don't forget what I learned.
36. As a Learner, I want Home to show how many Items are due, so that I know what's waiting.
37. As a Learner, I want reviews to use the same Exercise types as Lessons, so that reviewing is familiar.
38. As a Learner, I want my answers to grade each Item automatically (mistake = Again, hint or slow = Hard, clean = Good), so that I never rate myself.
39. As a Learner, I want Items scheduled by FSRS from those grades, so that review timing adapts to what I actually remember.
40. As a Learner, I want review Items mixed into Lessons, so that old Items stay fresh.

### Motivation
41. As a Learner, I want 10 XP for finishing a Lesson, +5 if I made no mistakes, so that effort and accuracy are rewarded.
42. As a Learner, I want 5 XP for redoing a finished Lesson, so that practice counts but grinding doesn't pay off.
43. As a Learner, I want 1 XP per reviewed Item, at most once per Item per day, so that reviewing is worth it.
44. As a Learner, I want a Streak of consecutive Studied days (at least 10 XP, Berlin time, ending at 04:00), so that I keep a daily habit.
45. As a Learner, I want the first missed day each week forgiven automatically, so that one sick day doesn't erase months of Streak.
46. As a Learner, I want a Leaderboard page with this week's XP ranking of the three of us, so that we motivate each other.
47. As a Learner, I want last week's winner shown with a crown, so that winning a week feels like something.
48. As a Learner, I want each Learner's current Streak and total XP on the Leaderboard, so that long-term effort is visible.

### Reliability
49. As a Learner, I want my Lesson results saved in one go when I finish, retrying if the connection drops, so that a bad connection never loses a finished Lesson.
50. As a Learner, I want my progress synced across my devices, so that I can switch between phone and laptop.
51. As a Learner, I want audio to play reliably on iPhone after a tap, so that listening Exercises never stay silent.

### Content workflow (developer)
52. As the developer, I want all Course content as YAML files in the repo (an Item registry plus one file per Lesson), so that changes show up as readable git diffs.
53. As the developer, I want a validator that rejects content with unknown Items, Pinyin that doesn't match CC-CEDICT, Words missing from the dictionaries, broken references or a blown Item budget, so that mistakes are caught before review.
54. As the developer, I want one command that generates the audio for every Item, Scene line and tile sentence, regenerating only what changed, so that audio stays in sync cheaply.
55. As the developer, I want per-Item pronunciation overrides, so that wrong readings (长 → cháng) and tone sandhi (不辣 → bú là) are spoken correctly.
56. As the developer, I want a documented workflow in which Claude drafts one Unit per Claude Code session from the open sources, so that the Course grows at €0.
57. As the developer, I want each Item's source recorded and an attribution file kept, so that the CC BY-SA licences are honoured.
58. As the developer, I want every push to `main` to deploy automatically, so that shipping takes no effort.

## Implementation Decisions

- **Stack** ([Tech stack and architecture](../mandarin-trainer/issues/08-tech-stack-and-architecture.md)):
  - React + TypeScript + Vite static single-page app, React Router, Tailwind, `vite-plugin-pwa`.
  - Pages: Home, Lesson, Review, Leaderboard, Settings.
  - Hosted as **Cloudflare Workers static assets** (free plan, no Worker code, SPA fallback via `not_found_handling`), built and deployed by Workers Builds from the private GitHub repo. Cloudflare steers new projects from Pages to Workers.
  - Online-only; no offline mode is required.
- **€0 rule**: no payment card on any account. Free-tier limits stopping things is accepted.
- **Auth**:
  - Supabase Auth with email + password, where the email is a hidden identity derived from the username (`<username>@learners.invalid`). The UI only ever shows a username.
  - The 3 users are created by hand; sign-ups and email confirmation are disabled.
- **Data** (Supabase Postgres, row-level security so each Learner reads and writes only their own rows):
  - card state per Learner × Item (FSRS fields)
  - review log per graded Item per session
  - XP events (Learner, amount, reason, timestamp, Lesson or Item reference)
  - Lesson completions
- **Leaderboard data**: a weekly XP view may read all three Learners' totals, but nothing else about other Learners.
- **Content is static**: compiled from YAML into JSON at build time and bundled with the app. It is never stored in the database.
- **Modules**:
  - **Content compiler/validator** (build-time). Input: the Item registry and Lesson files. Output: typed JSON or a list of errors. Checks: schema, references, CC-CEDICT Pinyin, dictionary presence, Stage budgets.
  - **Lesson engine** (pure, UI-independent). Takes a Lesson plus the Learner's card states and produces the Exercise sequence:
    - listen-and-pick with distractors from other Items
    - tone drills from Item syllables
    - tiles from authored sentences
    - match pairs
    - Role-play steps from the Scene
    It accepts answers, re-queues each missed Exercise once before the Role-play, and returns a session result: one grade per Item (Again / Hard / Good; Hard = hint used or answer slower than a threshold), mistakes count, and XP earned. Authored "pinned" Exercises in a Lesson file override generation.
  - **Scheduler**: a thin wrapper over `ts-fsrs` pinned to `FSRS-6`. It maps a session grade to an FSRS rating, creates a card on an Item's first Lesson, updates cards only when due (or on first learning), and keeps the review log.
  - **Progress rules** (pure): XP amounts, Studied days, the Streak with one automatic freeze per week, weekly windows (Europe/Berlin, 04:00 boundary), and the Leaderboard. All are computed from XP events, never stored as counters ([XP, Streak and Leaderboard rules](../mandarin-trainer/issues/10-xp-streak-leaderboard-rules.md)).
  - **Sync**: writes one session's results (card states, review log, XP events, completion) as a single batch at the end of the session, retrying with backoff until it succeeds.
  - **Audio pipeline** (developer script, Python): Kokoro v1.0, voice `zm_yunxi`, speed 0.9 ([TTS listening test](../mandarin-trainer/issues/14-tts-listening-test.md)).
    - It generates audio from text, or from the phoneme override when there is one.
    - Files are named by a hash of text + phonemes, with silence trimmed, as mono MP3 at 64 kbps, committed to the repo.
    - A manifest maps Item, line and sentence ids to files.
- **Pinyin fading**: an Item's Pinyin fades once its card is stable after a few clean reviews. The exact threshold is an engine parameter. Settings can disable fading. Revealing faded Pinyin counts as a hint.
- **Tone sandhi rules** ([Content schema and generation pipeline](../mandarin-trainer/issues/09-content-schema-and-pipeline.md)):
  - Pinyin shows the spoken tone for 不 and 一.
  - Third-tone sandhi is not marked in Pinyin, but the audio is natural, with a one-time hint.
  - Isolated-syllable tone drills test the base tone.
- **Lesson shape** ([What one Lesson looks like](../mandarin-trainer/issues/07-lesson-anatomy.md)):
  - Scene → Practice (10–15 Exercises) → missed Exercises once → Role-play.
  - Tone Lessons in Unit 0 skip the Scene. Every other Lesson has at least a mini-scene.
- **Course plan** ([Unit list and vocabulary budget](../mandarin-trainer/issues/06-unit-list-and-vocab-budget.md)):
  - about 800 Words + 250 Phrases over two Stages; Stage 1 ≈ 300 Words + 150 Phrases
  - Items from HSK 3.0 levels 1–2 plus travel extras
  - per-Unit budgets weighted
  - no grammar Units or explanations; no writing
- **Content licence**: `content/` is CC BY-SA 4.0, with an attribution file and a source per Item ([Open German–Mandarin content sources](../mandarin-trainer/issues/01-open-content-sources.md)).

## Testing Decisions

- Good tests exercise a module's **public interface** and observable behaviour (inputs → outputs), never internal helpers or component structure. They should read like the user stories.
- **Test-first** (with the `tdd` skill) for the pure modules, using Vitest:
  - **Lesson engine**: sequence shape, distractor choice, re-queue-once, Role-play placement, grading (Again/Hard/Good), XP.
  - **Progress rules**: XP amounts, Studied day threshold, the 04:00 Berlin boundary including DST changes, freeze once per week, weekly reset, last week's winner.
  - **Scheduler wrapper**: grade → rating mapping, first-learning card creation, due-only updates.
  - **Content validator**: each rejection rule plus a known-good fixture.
- **Sync**: tested against an in-memory fake of the backend adapter, covering retry and that a batch is applied all-or-nothing from the Learner's point of view.
- **One Playwright end-to-end test**: log in → play the sample Lesson to the end → see the end screen → reload and see the Lesson marked done. It runs against the fake backend adapter; Supabase is not used in CI.
- There is no prior art in the repo yet. The first tests in each module set the pattern.

## Out of Scope

- **Deferred past v1** (still open tickets on the map):
  - the daily push reminder ([Daily reminder behaviour](../mandarin-trainer/issues/13-daily-reminder.md))
  - speaking Exercises ([Speaking Exercises in v1](../mandarin-trainer/issues/12-speaking-exercises.md), [Test sherpa-onnx recognisers on an iPhone Home Screen app](../mandarin-trainer/issues/16-iphone-sherpa-asr-test.md))
  - character-only Exercises
  - backups
- **Out for good**:
  - public sign-up, more users, monetisation
  - other languages
  - handwriting, stroke order, typing characters
  - grammar Units and explanations
  - hearts/lives
  - offline use and use from mainland China
  - human or second-AI review of the Chinese, and in-app error reports
  - Duolingo branding or look

## Further Notes

- The v1 content target is Unit 0, Unit 1, and the Unit 4 sample Lesson. Units 2–9 follow ticket by ticket using the Unit 1 drafting pattern.
- Cloudflare Pages project creation with wrangler 4.169 redirects to Workers. Create the project via the REST API, or connect the GitHub repo in the dashboard ([Test microphone and speech recognition in an iPhone Home Screen app](../mandarin-trainer/issues/11-iphone-mic-test.md)).
- iOS plays audio only after a tap.
