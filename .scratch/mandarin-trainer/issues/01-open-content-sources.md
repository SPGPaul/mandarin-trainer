# Open German–Mandarin content sources

Type: research
Status: resolved
Blocked by: —

## Question

Which open data sources can seed a German → Mandarin (Simplified, Pinyin) course, and under what licences? Assess at least: HSK word lists (old 2.0 and new 3.0), HanDeDict / CC-CEDICT (German), Tatoeba cmn–deu sentence pairs, and existing Anki decks or other open courses for German speakers. For each: coverage of travel vocabulary, data quality, format, and whether we may redistribute derived content in a private repo/app. Recommend which to build on (AI-generated drafts from sources vs. importing a deck).

## Answer

Findings are on the `research/open-content-sources` branch in `research/open-content-sources.md`. Coverage was checked against a 100-word travel sample.

- **Recommendation**: build the Course from AI drafts over open reference data, then review by hand. Don't import an Anki deck.
- **HSK 3.0 levels 1–3** (`ivankra/hsk30` CSV or `drkameleon/complete-hsk-vocabulary` JSON, both MIT) set the vocabulary budget. They cover 70/100 travel words; 11 travel words (买单, 退房, 支付宝, 刷卡…) are in no HSK list.
- **HanDeDict** (CC BY-SA) is the main source of German glosses: 161k entries, 99/100 covered. Its meanings aren't ordered for travel, so a reviewer has to pick the right one.
- **CC-CEDICT** (CC BY-SA 4.0, English) is used to cross-check meanings and as the Pinyin reference.
- **Tatoeba cmn–deu** (CC BY 2.0 FR, about 39k pairs) supplies optional example sentences only. They are generic, about 18% are in Traditional characters, and some travel words have no example.
- **Wikivoyage phrasebooks** (German "Sprachführer Mandarin" and the English one, CC BY-SA 4.0) serve as per-Unit coverage checklists. Both miss mobile payment, and the German one has a few errors.
- **Anki decks are ruled out**: AnkiWeb's terms forbid redistribution, and decks with German glosses are built on copyrighted textbooks. No complete open course for German speakers exists.
- **Licensing**: course content will be CC BY-SA 4.0, with an attribution file and the source recorded for each item. App code is unaffected.
