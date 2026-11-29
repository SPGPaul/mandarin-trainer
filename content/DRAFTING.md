# Drafting a Unit

How Claude drafts one scenario Unit of the Course in a single Claude Code session. Unit 1 (Hello & about me, `units/01-hello/`) was drafted this way and is the reference for style and size. Units 2–9 each have their own ticket in `.scratch/v1/issues/` that follows this guide.

## Prompt

Start the session in a worktree on a `build/<nn>-unit-<n>` branch and give Claude the ticket:

> Implementiere `.scratch/v1/issues/<ticket>.md` gemäß `.scratch/v1/spec.md` und `content/DRAFTING.md`. Führe nach den Inhaltsänderungen `npm run content:dicts` und `npm run audio` aus.

The developer reviews the result in the git diff, mainly the German glosses and the Scenes.

## Inputs

| Source | What it decides | How to use it |
|---|---|---|
| **HSK 3.0** levels 1–2 ([ivankra/hsk30](https://github.com/ivankra/hsk30)) | Which Words are core vocabulary, and each Item's `level` | `npm run content:lookup -- <hanzi> …` prints the level (downloaded into `.cache/hsk/`). Prefer level 1–2 Words; take level 3+ only when the scenario needs them. |
| **HanDeDict** | The German gloss; every Word must be an entry | The lookup prints the entries. Pick the meaning that fits the trip, shorten it, and write it the way a German speaker would say it. `source: handedict` when the gloss comes from it. |
| **CC-CEDICT** | The Pinyin; cross-check of the meaning | The validator checks every Pinyin against it. If the English meaning disagrees with the German, trust CEDICT and re-check. |
| **Wikivoyage** ([Sprachführer Mandarin](https://de.wikivoyage.org/wiki/Sprachf%C3%BChrer_Mandarin), [Chinese phrasebook](https://en.wikivoyage.org/wiki/Chinese_phrasebook)) | The coverage checklist for the scenario | Read the sections for the Unit's scenario. Every phrase a tourist would really need should end up in the Unit (or be knowingly left for Stage 2). Both pages miss mobile payment, and the German page has a few errors. `source: wikivoyage` for a Phrase taken from there. |
| Tatoeba (cmn–deu), optional | Example sentences | Only Simplified sentences, cited as `source: tatoeba:#<id>`. |

Run `npm run content:dicts` once at the start: the lookup reads the full dictionaries from `.cache/dictionaries/`.

## Budget

Stage 1 has 300 Words and 150 Phrases (`course.yaml`); the validator fails the build when a Stage goes over. The per-Unit targets below are weighted by importance and add up to that budget. A Unit may move a few Items either way, but should not take from the others.

| Unit | Words | Phrases | Lessons |
|---|---|---|---|
| 1 Hello & about me (done) | 28 | 11 | 5 |
| 2 Numbers & prices | 30 | 12 | 5 |
| 3 Time & dates | 30 | 10 | 5 |
| 4 Food & drink (sample Lesson exists) | 55 | 25 | 9–10 |
| 5 Shopping & paying | 35 | 18 | 6–7 |
| 6 Getting around | 50 | 25 | 9–10 |
| 7 Hotel | 25 | 15 | 5 |
| 8 Sightseeing | 25 | 12 | 5 |
| 9 Help & health | 20 | 15 | 4–5 |

Unit 0 (Pinyin & tones, `units/00-pinyin/`, done) uses what is left over: its tone Lessons are built from `drills` on syllables heard alone (`tones: [ma3]` and `sounds: [[zhi1, zi1]]`) and need no Scene; only Lesson 4 introduces two Words (可以, 洗手间). A Lesson introduces **6–8 new Items**, which is enough for 10–15 Exercises and fits 5–8 minutes.

## Words, Phrases and the travel-extra rule

- A **Word** is learned on its own and must be in both CC-CEDICT and HanDeDict (`kind: word`).
- A **Phrase** is a fixed chunk learned as a whole (你好, 不客气, 听不懂). It need not be a dictionary entry, but its Pinyin must still match CEDICT word by word.
- **Travel extras**: an Item on no HSK list may be added when a tourist really needs it (买单, 退房, 扫码, 支付宝, 德国, 上海). Give it `level: travel`. There are about 150 of them in the whole Course, so roughly a quarter to a third of a Unit at most.
- `level` comes from the HSK 3.0 list: the level of that exact headword, `travel` otherwise (你好 is not listed on its own, so it is `travel`).
- `source` is where the gloss or Phrase was taken from or checked against: `handedict`, `cc-cedict`, `wikivoyage`, `tatoeba:#<id>`, or `ai` when it was written fresh.
- Ids are the Pinyin without tones (`zaijian`), stable forever. Add a hint when the Pinyin will collide later (`ta-she` for 她, leaving room for 他).
- An Item exists once in the Course. Reuse earlier Items freely in Scenes and tile sentences, but never list them in `newItems` again.

## Scene style

- One short, concrete trip situation per Lesson, named in a comment above `scene` (`# Im Taxi vom Flughafen`).
- 5–8 lines. Speakers are German role names (`Kellnerin`, `Fahrer`, `Verkäuferin`) or a Chinese name; the Learner is `Du` with `learner: true`. Learner lines become the Role-play answers, so most of them should answer the line before.
- Mostly Items the Learner knows or meets in this Lesson. A line may hold one or two unknown words when the German makes them clear (a name, 不会).
- Every new Item appears in the Scene and is listed in `items` of the line where it first appears.
- `german` is natural German, not a word-for-word gloss. Use the informal *du*. Keep it gender-neutral for the Learner (Ich bin aus Deutschland, not Ich bin Deutscher).
- Pinyin is lower case except names and places, with the spoken tone for 不 and 一 (bú shì, yí biàn) and third-tone sandhi unmarked (nǐ hǎo).
- No grammar explanations anywhere; patterns come from the Phrases and sentences.

## Tile sentences

Each Lesson has 2–5 `sentences`. A sentence's Chinese is its Items' Hanzi in order, so build it only from Items (new or earlier). Use them to practise the Lesson's new Items in a new combination, not only to repeat Scene lines.

## Audio and pronunciation

Kokoro reads most text correctly, but often misses neutral tones and 不/一 sandhi. Before running `npm run audio`, check its reading of every new Item and Scene line:

```sh
.venv/Scripts/python.exe -c "from kokoro import KPipeline; p = KPipeline(lang_code='z', repo_id='hexgrad/Kokoro-82M'); print(p.g2p('不客气')[0])"
```

Tones are arrows (→ 1, ↗ 2, ↓ 3, ↘ 4, none for neutral). Where Kokoro gets an Item's tone wrong, give the Item `phonemes` with a short comment saying why (`不客气` → `pu↗ kʰɤ↘ʨʰi`). The override is also used wherever the Item's Hanzi appear in Scene lines and tile sentences, so text that is not an Item cannot be fixed this way: rephrase it, or make it an Item.

## Checks before handing over

1. `npm run content:dicts` after any change to Chinese text, then `npm run content:check`.
2. Per Lesson: 6–8 new Items, all in the Scene, 2–5 tile sentences; the Unit's totals within its budget row.
3. The Wikivoyage checklist for the scenario is covered, or the gaps are named in the commit message.
4. `npm run audio`, then `npm test` (it fails when `audio/` is out of date) and `npm run build`.
5. Read the diff once as the Learner would: does every German line say what the Chinese says?
