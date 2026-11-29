# 12: Draft Unit 2 Numbers & prices

**What to build:** Claude drafts Unit 2 (Numbers & prices) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: numbers 0–100 and beyond, asking and understanding prices (多少钱), haggling at a market stall.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/02-numbers-prices/`; about 5 Lessons, each with a Scene and 6–8 new Items
- [x] About 30 Words and 12 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 2** (`content/units/02-numbers-prices/`, unit id `numbers`, title Zahlen & Preise): 5 Lessons, each with a Scene, 8 new Items and 3–5 tile sentences: Eins bis fünf (Baozi-Stand), Sechs bis null (WLAN-Passwort an der Hostel-Rezeption), Was kostet das? (Souvenirstand), Auf dem Markt handeln (Obststand, 斤), Zusammen, bitte (Kasse, Kleingeld, Wechselgeld).
  - **Budget**: 30 Words + 10 Phrases. The budget row allows 12 Phrases, but 5 Lessons × 8 new Items cap the Unit at 40; the 2 left over stay free for later Units.
  - **Audio**: 121 new clips. Kokoro reads 多少 as duōshǎo, 不贵 as bù guì, 一共 as yī gòng and 一斤 as yī jīn, so 6 Items got `phonemes` overrides (多少, 多少钱, 多少钱一斤, 一共, 一共多少钱, 不贵), checked with Kokoro's G2P. The vendor lines in Lesson 4 say 十块 instead of 十块一斤, because 一斤 alone is not an Item and can't be overridden.
  - **Wikivoyage**: covered 0–10, compound numbers, 百, 千, 两, 半, 多少钱, 这个多少钱, 太贵了, 便宜（一点）, 不要, 好吧/算了, 没有, 零钱. Left out for now: 万/亿, 元/毛/角 (people say 块 when speaking; price tags show ¥), 幺 for 1 in phone numbers, ordinals 第一, 我带的钱不够. Paying (现金, 信用卡, 换钱, 袋子, 扫码) belongs to Unit 5 Shopping & paying.
