# Open German–Mandarin content sources

Research for ticket `01-open-content-sources`. Date: 2026-11-28.

**Question:** Which open data sources can seed a German → Mandarin (Simplified, Pinyin) Course, and under what licences? For each source: travel-vocabulary coverage, quality, format, and whether we may redistribute derived content in a private repo/app.

## TL;DR / recommendation

Build the Course from **AI drafts made over open reference data**, not by importing a deck.

1. **Backbone word list: HSK 3.0 levels 1–3**, taken from `ivankra/hsk30` (cleaned CSV) or `drkameleon/complete-hsk-vocabulary` (JSON). Use the list as a *budget and frequency guide*, not as the unit structure. It covers 70 of a 100-word travel probe set.
2. **German glosses: HanDeDict** (CC BY-SA). Use it as the reference the AI drafts against and the human checks against. It has 161k entries and is still edited actively. Its sense ordering is not tuned for travel, so reviewers must pick the travel sense.
3. **Disambiguation and English cross-check: CC-CEDICT** (CC BY-SA 4.0).
4. **Example sentences: Tatoeba cmn→deu** (CC BY 2.0 FR), filtered to Simplified and to sentences that contain unit vocabulary. Use them as optional extra examples. They are too generic to be the core of a scenario lesson.
5. **Scenario phrase checklists: Wikivoyage phrasebooks** (CC BY-SA). The German *Sprachführer Mandarin* and the English *Chinese phrasebook* are already organised by the trip scenarios we want. Use them as a checklist of what each Unit must cover, not as copy.
6. **Do not import Anki decks.** The AnkiWeb terms only grant downloaders a personal-study licence and forbid redistribution. The German-language decks that exist are built on copyrighted textbooks.

**Licence consequence:** Most of these sources are ShareAlike. Content in the repo that is adapted from them should be marked **CC BY-SA 4.0**, with an attribution file. That is compatible with all the sources above. App code is not affected. Keeping the repo private and the app limited to three people creates no conflict. See [Licensing](#licensing-what-we-may-do-with-derived-content).

## Summary table

| Source | Licence | Format | Size | Travel coverage (100-word probe) | Quality for us |
|---|---|---|---|---|---|
| HSK 3.0 list (ivankra/hsk30, drkameleon) | Repos MIT; underlying list is a PRC MoE standard (copyright status unclear) | CSV / JSON | 11,092 terms; L1–3 ≈ 2,200 | 70/100 in L1–3 | Clean, but English meanings only (from CEDICT) |
| HSK 2.0 list (via drkameleon) | MIT repo; Hanban original | JSON | 5,000; L1–3 = 600 | 56/100 in L1–3 | Old, smaller; a good "survival" core |
| HanDeDict | CC BY-SA (2.0 DE on site, 3.0 in file header) | CEDICT text format + edit history | 161,190 entries | 99/100 | Broad; some odd sense ordering; actively edited |
| CC-CEDICT | CC BY-SA 4.0 | CEDICT text format | 125,485 entries | 98/100 | High; English only |
| Tatoeba cmn→deu | CC BY 2.0 FR (CC0 subset is negligible) | TSV | 39,024 pairs / 31,785 zh sentences | 93/100 words occur at least once | Mixed; not scenario-based; some Traditional script |
| Wikivoyage *Sprachführer Mandarin* (de) | CC BY-SA 4.0 | Wikitext | ~345 entries | Scenario-organised | Good skeleton; some errors; no mobile payment |
| Wikivoyage *Chinese phrasebook* (en) | CC BY-SA 4.0 | Wikitext | ~500+ entries | Scenario-organised, "guide" status | Good; English, not German |
| Wikibooks *Chinesisch* (de) | CC BY-SA 4.0 | Wiki | 1 German lesson | Negligible | Abandoned (last edited 2022) |
| AnkiWeb shared decks | Personal use only; no redistribution | .apkg | various | English-gloss HSK decks; 2 German textbook decks | Not usable as a source |

The "travel coverage" column comes from a probe that I ran (see [Method](#method-travel-vocabulary-probe)).

## 1. HSK word lists (2.0 and 3.0)

**What they are.** HSK 2.0 (2009/2012) has 6 levels: 150 / 150 / 300 / 600 / 1,300 / 2,500 new words, 5,000 in total. HSK 3.0 is the 2021 *国际中文教育中文水平等级标准* (GF 0025-2021). It has levels 1–6 plus a combined band for 7–9, with about 11k words. The level counts below come from the downloaded `complete.min.json`, which lists words exclusive to each level: new-1 506, new-2 750, new-3 953, new-4 972, new-5 1,059, new-6 1,123, new-7 5,606; old-1 150, old-2 150, old-3 299, old-4 601, old-5 1,298, old-6 2,500.

**Best machine-readable sources.**
- [`ivankra/hsk30`](https://github.com/ivankra/hsk30): `hsk30.csv` with 11,092 terms. Fields: ID, Simplified, Traditional, Pinyin, POS, Level, WebNo, WebPinyin, OCR, Variants, CEDICT. It also has a character list and a grammar list. Code is MIT. Data comes from `elkmovie/hsk30` (proof-read OCR of the official PDF) and `shawkynasr/HSK-official-Query-System` (pinyin and POS from the official HSK site), both MIT. The README notes that the original is a PRC Ministry of Education document (版权所有：中华人民共和国教育部) that "depending on PRC law specifics might be public domain".
- [`drkameleon/complete-hsk-vocabulary`](https://github.com/drkameleon/complete-hsk-vocabulary): MIT. `complete.json` and `complete.min.json` cover HSK 2.0 and 3.0 in one file, with per-level "exclusive" and "inclusive" lists. Fields: simplified, radical, levels, frequency rank, POS, and forms (traditional, pinyin in several romanisations, **English** meanings from CC-CEDICT, classifiers). Because the meanings come from CC-CEDICT, they carry CC BY-SA 4.0 even though the repo says MIT.

**Coverage.** HSK 3.0 L1–3 covers 70 of 100 probe words; HSK 2.0 L1–3 covers 56. Eleven probe words appear in *no* HSK list at any level, and they are typical traveller words: 你好 (as a word), 德国/德国人, 买单, 直走, 入住, 退房, 无线网, 支付宝, 刷卡, 几点. The HSK lists are exam-oriented. They cover general frequency well and miss trip-specific chunks.

**Fit with "between survival and HSK 3".** HSK 3.0 L1–3 is about 2,200 cumulative words, which is more than the target. HSK 2.0 L1–3 is 600 words, which is closer. The unit budget (ticket 06) should probably take **HSK 3.0 L1–2 (~1,250) as the pool**, plus a hand-picked travel supplement.

**Licence.** A plain word list (headword + level) is largely factual. The repos above are MIT. The MoE copyright notice is a theoretical risk for wholesale republication, but it is negligible for a private three-person app. **Usable.**

## 2. HanDeDict (Chinese–German)

**Source.** [handedict.zydeo.net](https://handedict.zydeo.net/de/read/about), maintained by Gábor L Ugray. The original HanDeDict was developed 2006–2011 with the Chinesisch-Deutsche Gesellschaft e.V. Hamburg. It went offline in 2015 and was rescued from the Wayback Machine.

**Licence.** The About page says CC BY-SA 2.0 DE ([about](https://handedict.zydeo.net/de/read/about), [licence](https://creativecommons.org/licenses/by-sa/2.0/de/)). The header of the downloadable file says **"Lizenz: CC-BY-SA 3.0"** ([deed](https://creativecommons.org/licenses/by-sa/3.0/deed.de)). Either way it is BY-SA. Both 2.0 and 3.0 allow adaptations to be released under a *later* BY-SA version, so the derived content can go out under 4.0.

**Format.** The file is `handedict.u8.gz`, rebuilt daily. Download it at `https://handedict.zydeo.net/api/export/download/handedict.u8.gz`; metadata is at `/api/export/downloadinfo`. It is about 11 MB gzipped and 62 MB raw. Format is CEDICT-compatible (`Traditional Simplified [pin1 yin1] /gloss/gloss/`). Each entry is preceded by comment lines that hold its full edit history. Glosses carry German part-of-speech tags (S, V, Adj …), sometimes domain tags (Ess, Med, Wirtsch), and inline example sentences (`Bsp.: … -- …`).

**Size and activity (measured).** 161,190 entries. 74,791 of them were last edited by a human after the 2011/2016 imports, and 6,000–15,000 entries a year have been edited since 2020 (6,701 so far in 2026). The project is alive.

**Coverage.** 99/100 probe words. Only 无线网 is missing; 无线 and WLAN-type entries exist.

**Quality (spot checks).** Mostly good and concise: 退房 → "auschecken", 厕所 → "Toilette", 辣 → "scharf (Ess)", 筷子 → "Essstäbchen", 出租车 → "Taxi" with examples. **Sense ordering is not tuned for travel:** 买单 lists "Kaufauftrag" first and "bezahlen" second, and 打折 gives only "Rabatt" with no verb sense ("Rabatt geben"). Some entries still carry the old "(u.E.)" (unverified) marker in their history. This is fine as a *reference* that a human reviewer checks against. It is not good enough to copy glosses unchecked.

**Verdict.** **The primary German gloss source.**

## 3. CC-CEDICT (Chinese–English)

**Source and licence.** [cc-cedict.org](https://cc-cedict.org/wiki/) and the [MDBG download](https://www.mdbg.net/chinese/dictionary?page=cc-cedict). The file header says **CC BY-SA 4.0**, 125,485 entries, dated 2026-11-28. (Older mirrors, e.g. the Zydeo README, still say 3.0.)

**Format.** The same CEDICT line format, without history. It is updated daily.

**Coverage and quality.** 98/100 probe words (missing 直走 and 无线网). It has the most consistent pinyin and sense splitting of all the sources, but it is English only.

**Use.** A second opinion for the AI drafter and the reviewers (German colleagues read English well). It is also the canonical pinyin source when HanDeDict and HSK disagree. **There is no German variant of CC-CEDICT itself.** HanDeDict *is* the German CEDICT derivative.

## 4. Tatoeba cmn–deu sentence pairs

**Licence.** Sentences are **CC BY 2.0 FR**, and a small subset is also CC0 ([downloads](https://tatoeba.org/de/downloads), [FAQ](https://en.wiki.tatoeba.org/articles/show/faq)). Attribution means naming Tatoeba with a link and the licence. Audio has a per-recording licence set by each contributor, and recordings without a stated licence must not be used outside Tatoeba. In the current CC0 export only 1 Mandarin and 46 German sentences are CC0, so in practice everything is CC BY.

**Format.** Weekly TSV exports. The ones we need are `per_language/cmn/cmn_sentences.tsv.bz2` (89,368 Mandarin sentences), `per_language/deu/deu_sentences.tsv.bz2` (788,134), and `per_language/cmn/cmn-deu_links.tsv.bz2`. There is also a Mandarin *transcriptions* export (pinyin) and `sentences_with_audio` with a licence per recording. Base URL: `https://downloads.tatoeba.org/exports/`.

**Size (measured).** 39,024 direct cmn→deu links covering **31,785 distinct Mandarin sentences**. The median length is 9 characters, which is good for beginners. At least 5,850 (~18%) contain Traditional-only characters (e.g. 們, 這, 說) and need filtering or conversion.

**Coverage.** 93 of the 100 probe words occur in at least one paired sentence. **None** were found for 菜单, 结账, 退房, 支付宝, 微信, 银行卡 or 药店. Counts for travel words are low: 出租车 15, 厕所 9, 过敏 4, 打折 1. The sentences are general conversation ("汤姆游了泳。 – Tom schwamm."), not scenario dialogues.

**Quality.** Community translations, which are mostly correct but vary in register. The German side is sometimes translated via English, so it can be stilted. Tatoeba sentences cannot be taken as-is. A filter (Simplified only, length ≤ ~15 characters, contains unit vocabulary) plus human review is required.

**Verdict.** A **useful secondary pool** of real example sentences for vocabulary drilling. It is not suitable as the scenario backbone.

## 5. Existing Anki decks and open courses for German speakers

**AnkiWeb shared decks.** The [AnkiWeb Terms](https://ankiweb.net/account/terms) give downloaders a licence "to use the material in your personal studies". Redistributing, re-uploading or publishing needs explicit permission from the copyright holder. That rules out importing a deck's content into our repo. On content:
- The good HSK decks are English-gloss: e.g. [Hanping HSK 1–6 (2012, 5,000 words)](https://ankiweb.net/shared/info/2072064249) and [New HSK 3.0 Vocabulary and Characters](https://ankiweb.net/shared/info/1144807196).
- German-gloss decks are tied to textbooks, e.g. *Boya Chinese Elementary I* ([deck](https://ankiweb.net/shared/info/1855818143)) and *Hanyu Jiaocheng* ([deck](https://ankiweb.net/shared/info/1281990477)). Their content derives from copyrighted textbooks, which is a second reason not to use them.
- We would also gain little: HSK 3.0 data plus HanDeDict already gives us the same material with clear licences.

**Wikivoyage phrasebooks (open, scenario-organised).**
- German: [*Sprachführer Mandarin*](https://de.wikivoyage.org/wiki/Sprachf%C3%BChrer_Mandarin). CC BY-SA 4.0, about 345 phrase entries in sections Grundlagen, Probleme, Zahlen, Zeit, Geld, Unterkunft, Essen, Einkaufen, Fahren (Richtung, Bus und Bahn), Behörde. Format is German → 简体 + pinyin. This almost exactly matches our unit list. Quality is mixed, and the text needs review. Errors found include "Schinken: 腿" (should be 火腿), the Traditional/variant 荳子 for "Bohnen", and "Ich spreche kein …: 我不说 …" (unidiomatic). **There is no mobile payment at all** (WeChat Pay / Alipay / QR codes), which is essential in mainland China today.
- English: [*Chinese phrasebook*](https://en.wikivoyage.org/wiki/Chinese_phrasebook). CC BY-SA 4.0, "guide" status, more complete (lodging, eating, bars, transport, directions, money, shopping, driving, telephone/internet, doctor, authority). It shows Simplified, then Traditional, then pinyin. It also has no WeChat/Alipay content.
- Use both as **coverage checklists per Unit** and as a cross-check for AI drafts.

**Wikibooks.** [*Chinesisch*](https://de.wikibooks.org/wiki/Chinesisch) (CC BY-SA 4.0) has pronunciation and tones and a single German lesson. The vocabulary lists are empty and it was last edited in 2022. Not useful beyond a tone explanation.

**Other open courses for German speakers.** I found no openly licensed, complete German-language Mandarin course. Commercial phrasebooks (Kauderwelsch, Langenscheidt, "für Dummies") and the free [MosaLingua PDF](https://www.mosalingua.com/de/kostenloser-chinesisch-sprachfuehrer/) are all-rights-reserved and are excluded.

## Licensing: what we may do with derived content

- **Private repo, three users.** Keeping a copy privately is not "sharing" under CC, so it triggers no obligations. Giving the app to the two colleagues *is* sharing, so we should comply anyway. Compliance is cheap.
- **ShareAlike scope.** BY-SA applies to *adapted material*. Here that means the content files that copy glosses, sentences or phrases from HanDeDict, CC-CEDICT or Wikivoyage. It does not reach the app code that displays them. Put content under `content/` with `LICENSE` = CC BY-SA 4.0 and an `ATTRIBUTION.md` that lists each source, its URL, its licence, and "modified".
- **Compatibility.** CC BY 2.0 FR (Tatoeba) material may be included in a BY-SA 4.0 work as long as the attribution is kept. CC BY-SA 2.0 DE and 3.0 (HanDeDict) allow adaptations under a later BY-SA version, so **CC BY-SA 4.0 for the whole content set is consistent**. MIT HSK data imposes nothing beyond the notice.
- **AI drafts.** Drafts that are written fresh and only *checked* against a dictionary are mostly not adaptations. Glosses or sentences copied verbatim are, so attribute them. Simplest rule: **treat everything in `content/` as CC BY-SA 4.0** and record a `source` field per item (e.g. `tatoeba:#12345`, `handedict`, `ai`) for traceability.
- **Excluded:** AnkiWeb decks, textbook-derived material, commercial phrasebooks, and Tatoeba audio without an explicit licence. TTS is the subject of ticket 02.

## Recommended pipeline (input to tickets 06 and 09)

1. **Units and phrases:** Draft the scenario phrase list per Unit with AI, using the Wikivoyage *Sprachführer* sections as the checklist. Add modern essentials the sources lack: 扫码, 微信支付, 支付宝, 无线网/WiFi密码, 滴滴, 高铁, 身份证/护照 checks.
2. **Vocabulary:** Extract each phrase's words and tag them with their HSK 3.0 level (`ivankra/hsk30`). Words outside HSK are allowed but are flagged as "travel extra".
3. **Glosses:** Give the AI the HanDeDict entry, plus the CC-CEDICT entry as a cross-check, to pick the travel sense in German. A human reviewer approves it in a git PR.
4. **Examples:** Optionally add 1–3 Tatoeba cmn→deu pairs per word, filtered (Simplified only, short, contains the word), keeping each Tatoeba ID for attribution.
5. **Pinyin:** Generate pinyin with tone marks from CEDICT readings per word, not per character, to handle polyphones (e.g. 便宜 *piányi*). A human checks it.

## Method: travel-vocabulary probe

I hand-picked 100 Simplified words for the planned Units (greetings, numbers/prices, restaurant, taxi/directions, hotel, shopping/payment, health/emergency, sightseeing, time/weather). I then checked them against the files downloaded on 2026-11-28 (HanDeDict, CC-CEDICT, `drkameleon` `complete.min.json`, Tatoeba per-language exports). The script and the downloaded data are in the session scratchpad only and are not committed. Results:

- HanDeDict 99/100; CC-CEDICT 98/100.
- HSK 3.0 L1–3: 70/100; HSK 2.0 L1–3: 56/100. The 11 words in no HSK list are listed in §1.
- Tatoeba: the 7 probe words with no paired cmn→deu sentence are listed in §4.

## Sources

- HanDeDict about page (licence, history): https://handedict.zydeo.net/de/read/about
- HanDeDict data file (header licence, format): https://handedict.zydeo.net/api/export/download/handedict.u8.gz
- HanDeDict editor's repo, referenced in the file header: https://github.com/gugray/HanDeDict
- CC BY-SA 2.0 DE: https://creativecommons.org/licenses/by-sa/2.0/de/ · CC BY-SA 3.0: https://creativecommons.org/licenses/by-sa/3.0/deed.de · CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/
- CC-CEDICT wiki (licence): https://cc-cedict.org/wiki/ · download: https://www.mdbg.net/chinese/dictionary?page=cc-cedict
- Tatoeba downloads (licences, file formats): https://tatoeba.org/de/downloads · FAQ (attribution): https://en.wiki.tatoeba.org/articles/show/faq · export base: https://downloads.tatoeba.org/exports/
- HSK 3.0 cleaned list: https://github.com/ivankra/hsk30
- HSK 2.0 + 3.0 combined JSON: https://github.com/drkameleon/complete-hsk-vocabulary
- AnkiWeb Terms (shared-deck licence): https://ankiweb.net/account/terms
- AnkiWeb decks: https://ankiweb.net/shared/info/2072064249 · https://ankiweb.net/shared/info/1144807196 · https://ankiweb.net/shared/info/1855818143 · https://ankiweb.net/shared/info/1281990477
- Wikivoyage *Sprachführer Mandarin*: https://de.wikivoyage.org/wiki/Sprachf%C3%BChrer_Mandarin
- Wikivoyage *Chinese phrasebook*: https://en.wikivoyage.org/wiki/Chinese_phrasebook
- Wikibooks *Chinesisch*: https://de.wikibooks.org/wiki/Chinesisch
