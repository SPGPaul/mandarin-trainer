# 17: Draft Unit 7 Hotel

**What to build:** Claude drafts Unit 7 (Hotel) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: check-in and check-out (退房), the room, Wi-Fi, problems and requests at reception.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/07-hotel/`; about 5 Lessons, each with a Scene and 6–8 new Items
- [x] About 25 Words and 15 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 7** (`content/units/07-hotel/`, unit id `hotel`, title Im Hotel): 5 Lessons, each with a Scene, 7–8 new Items and 4–5 tile sentences: Einchecken (我订了房间, 住, 晚, 押金, 房卡, 楼, 电梯), Gibt es noch ein Zimmer? (Hostel ohne Reservierung: 有房间吗, 单人间/双人间, 满, 一晚多少钱, 含早餐吗, 安静, 干净), Das WLAN geht nicht (上网, 免费, 连不上, 网, 慢, 条, 毛巾), Die Klimaanlage ist kaputt (空调, 坏了, 没有热水, 洗澡, 修, 太吵了, 能不能, 门打不开), Auschecken (几点退房, 退房, 打扫, 叫醒, 帮, 寄存行李, 退, 欢迎再来).
  - **Budget**: 25 Words + 14 Phrases (39 Items), one Phrase under the row to leave room for Unit 9. 17 are travel extras. Stage 1 now has 256 of 300 Words and 110 of 150 Phrases.
  - **Not in HanDeDict**, so Phrases: 房卡, 没有热水 (热水), 寄存行李 (寄存), 门打不开; 连不上 and 能不能 are no CEDICT entries, so their 不 carries its tone (lián bú shàng, néng bù néng, dǎ bù kāi).
  - **Audio**: 122 new clips. 6 `phonemes` overrides: yì and neutral 少 in 一晚多少钱, bú in 连不上, third-tone sandhi in 洗澡, 打扫 and 几点退房, neutral 李 in 寄存行李.
  - **Wikivoyage** (Unterkunft; Lodging): covered 有房间吗, Einzel-/Doppelzimmer und Preis, ruhiges Zimmer, Nächte, Frühstück, Zimmer putzen, wecken, auschecken, plus Wi-Fi, Kaution and Zimmerkarte, which both pages miss. Left out for now: safe (保险箱), telephone, TV, bedsheets, bathroom, a bigger or cheaper room, breakfast time.
