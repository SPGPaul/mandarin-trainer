# 16: Draft Unit 6 Getting around

**What to build:** Claude drafts Unit 6 (Getting around) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: taxi and Didi, asking the way, metro, high-speed rail tickets and stations.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/06-getting-around/`; about 9–10 Lessons, each with a Scene and 6–8 new Items
- [x] About 50 Words and 25 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 6** (`content/units/06-getting-around/`, unit id `getting-around`, title Unterwegs): 10 Lessons, each with a Scene, 7–8 new Items and 4–5 tile sentences: Wo ist die U-Bahn? (Weg fragen, 哪儿/那儿, 怎么走, 走路), Links oder rechts? (一直走, 路口, 往左/右走, 旁边, 对面), Im Taxi (师傅, 请打表, 堵车, 在这儿停), Ein Auto per App (打车, 滴滴, 地址, 门口, 我马上到), Mit der U-Bahn (几号线, 换, 站, 下一站, 出口), Eine Fahrkarte kaufen (还有票吗, 高铁, 二等座, 张), Der Zug hat Verspätung (检票, 晚点了, 行李, 座位, 来不及了), Mit dem Bus (几路, 公交车, 车站, 马路, 请告诉我), Am Flughafen (航班, 靠窗的座位, 托运, 登机口, 一路平安), Ich habe mich verlaufen (我迷路了, 附近, 近, 骑自行车, 地图).
  - **Budget**: 50 Words + 25 Phrases (75 Items), 29 of them travel extras.
  - **Audio**: 18 Items got `phonemes` overrides: neutral 边, 傅, 李, 诉 and 不 (来不及了); 儿 without a tone of its own (哪儿, 那儿, 在这儿停, 你在哪儿); third-tone sandhi (往左走, 请打表, 我马上到, 几点的, 晚点了, 开始检票); 长 as cháng (多长时间); 下一站 with yí.
  - **Drill fix**: `drillSyllables` split 在这儿停 (zài zhèr tíng) as 在 zà, 这 i, 儿 zhèr, so tone drills got a wrong pairing and misaki crashed on the erhua syllable `zher4` in `npm run audio`. Now a 儿 after another character is erhua and gets no syllable of its own, and erhua syllables are left out of the drills (`src/lesson/pinyin.ts`, test in `scripts/audio/plan.test.ts`). As a side effect, 一点儿 and 你在哪儿 now get their other syllables drilled.
  - **Wikivoyage gaps** (left for later): compass directions 东南西北, one-way/return tickets, sleeper trains, boats and ferries, and taxi requests such as asking the driver to slow down.
