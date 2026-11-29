# 13: Draft Unit 3 Time & dates

**What to build:** Claude drafts Unit 3 (Time & dates) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: clock times, days of the week, today/tomorrow, dates, opening times.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/03-time-dates/`; about 5 Lessons, each with a Scene and 6–8 new Items
- [x] About 30 Words and 10 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 3** (`content/units/03-time-dates/`, unit id `time`, title Zeit & Datum): 5 Lessons, each with a Scene, 8 new Items and 5 tile sentences: Wie spät ist es? (Hostel-Schlafsaal, Handy leer), Morgens, mittags, abends (Treffen mit Wang Li am Telefon ausmachen), Heute, morgen, gestern (Gemeinschaftsraum im Hostel), Welcher Tag ist heute? (Plaudern im Taxi), Wann habt ihr geöffnet? (Teehaus am 1. Mai geschlossen).
  - **Budget**: 31 Words + 9 Phrases (40 Items, the cap of 5 Lessons × 8). The numbers come from Unit 2 (一 … 十, 两, 半, 几); weekdays, months and dates are built from them with 星期, 月 and 号 instead of being new Items. 12 of the 40 are travel extras (not on HSK as their own headword).
  - **Audio**: 124 new clips. 6 Items got `phonemes` overrides, checked with Kokoro's G2P: 一刻 (yī kè → yí kè), 什么时候 (shíhòu → shíhou), 早上 and 晚上 (上 read as fourth tone, should be neutral), 现在几点 and 几点开门 (no third-tone sandhi on 几点). The taxi Scene says 不，周末我在北京 instead of 不在, because Kokoro reads 不在 as bù zài and 不在 is not an Item.
  - **Wikivoyage**: covered 现在, 现在几点, 点, 分, 半, 一刻, 小时, 早上/上午/中午/下午/晚上, 今天/明天/昨天, 星期 with 一 … 六 and 天, 下个星期, 周末, 月 with the numbers, 号, 几号, plus 开门/关门/到 for opening times. Left out for now: 以前/以后, 分钟 and the durations 个星期/个月/年, 前天/后天, 上个星期, 星期日, 钟 in 九点钟, 三刻/差 (Viertel vor), and the formal 时/日/周 forms.
