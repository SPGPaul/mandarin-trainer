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
npm run build      # production build into dist/ (fails on content errors)
npm run content:check   # validate content/ on its own
npm run content:dicts   # after changing Chinese text: download CC-CEDICT + HanDeDict, refresh the extracts
npm run content:lookup -- 你好 再见   # while drafting: HSK 3.0 level, CC-CEDICT and HanDeDict entries
npm run audio           # after changing content: generate the missing audio clips (needs the Python setup below)
```

## Content

`content/course.yaml` holds the Stages (with their Item budgets) and Units, `content/items.yaml` the Item registry, and `content/units/<nn-unit>/lesson-NN.yaml` one file per Lesson. At build time `scripts/content/` validates it and compiles it into the typed Course that the app imports from `src/content`. The validator rejects:
- schema errors and misspelt fields
- unknown Item or Unit references
- Pinyin that doesn't match CC-CEDICT (spoken tone for 不/一, third-tone sandhi unmarked)
- Words missing from CC-CEDICT or HanDeDict
- duplicate ids, or an Item introduced by two Lessons
- Stage budget overruns

New Units are drafted by Claude, one Unit per session, following [`content/DRAFTING.md`](content/DRAFTING.md) (sources, budget, Scene style, pronunciation checks).

The dictionaries are checked against small committed extracts in `content/dictionaries/`, so CI and Cloudflare builds need no download. Sources and licences are listed in [`content/ATTRIBUTION.md`](content/ATTRIBUTION.md).

## Audio

All audio is generated ahead of time with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) v1.0 (Apache-2.0), voice `zm_yunxi`, speed 0.9, and committed under `audio/`. `npm run audio` gives every Item, Scene line and tile sentence a clip, and every toned syllable of an Item a tone-drill clip:
- A clip's file name is a hash of its text + phonemes, so a re-run without content changes generates nothing. Clips the content no longer uses are deleted.
- An Item's `phonemes` in `content/items.yaml` override Kokoro's reading, also where its Hanzi occur in a Scene line or tile sentence (`不辣` → `pu↗la↘`, spoken bú là). Tones are arrows: → 1, ↗ 2, ↓ 3, ↘ 4.
- Tone-drill clips say one syllable alone in its base tone (不 as bù, 一 as yī; neutral-tone syllables get none). The tone is forced: the syllable goes to Kokoro as misaki phonemes made from its Pinyin (`la4` → `la↘`).
- Silence is trimmed from both ends; output is mono MP3 at 64 kbps.
- `audio/manifest.json` leads from ids to files: `items.<item id>`, `lines.<lesson id>[<line index>]`, `sentences.<lesson id>.<sentence id>`, `syllables.<pinyin with tone digit>` (e.g. `syllables.la4`).

A Vitest test fails when `audio/` is out of date with `content/`.

One-time setup: Python 3.10 or newer in a `.venv` at the repo root, with PyTorch for CPU (no GPU, account or card needed). The first run downloads the Kokoro model (~330 MB) from Hugging Face.

```sh
python -m venv .venv            # or: uv venv --python 3.11 .venv
.venv/Scripts/pip install -r scripts/audio/requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu   # Windows
.venv/bin/pip install -r scripts/audio/requirements.txt --extra-index-url https://download.pytorch.org/whl/cpu       # macOS/Linux
```

Set `AUDIO_PYTHON` to use a Python somewhere else. `scripts/audio/plan.ts` decides what to render, and `scripts/audio/render.py` only talks to Kokoro.

## Layout

| Folder | Contents |
|---|---|
| `src/` | The app (React + TypeScript + Vite, Tailwind, React Router) |
| `content/` | Course content as YAML (licensed CC BY-SA 4.0) |
| `audio/` | Generated audio clips and their manifest |
| `scripts/` | Content and audio tools |
| `supabase/` | Database migrations |
| `e2e/` | Playwright tests |

## Rules

- **€0**: no payment card on any account (Cloudflare, Supabase, …). Hitting a free limit is acceptable.
- Every push to `main` deploys to Cloudflare (Workers static assets, configured in `wrangler.jsonc`).
