# 19: Draft Unit 9 Help & health

**What to build:** Claude drafts Unit 9 (Help & health) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: emergencies, pharmacy and doctor, feeling unwell, lost items, police.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/09-help/`; about 4–5 Lessons, each with a Scene and 6–8 new Items
- [x] About 20 Words and 15 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 9** (`content/units/09-help/`, unit id `help`, title Hilfe & Gesundheit): 5 Lessons, each with a Scene, 6–7 new Items and 4–5 tile sentences: Mir geht's nicht gut (你怎么了, 不舒服, 头疼, 发烧, 感冒, 多休息), In der Apotheke (药店, 拉肚子, 药, 一天几次, 次, 多喝水), Beim Arzt (医院, 医生, 哪儿不舒服, 疼, 检查, 不要紧), Hilfe! (救命, 请帮帮我, 快叫救护车, 救护车, 小心, 危险), Die Geldbörse ist weg (派出所, 警察, 我要报警, 我的钱包丢了, 钱包, 被偷了, 大使馆).
  - **Budget**: 20 Words + 11 Phrases (31 Items). Stage 1 is now full on Words (300/300) and has 131/150 Phrases. 13 are travel extras, which takes the Course to 156, a little over the "about 150" in the guide. Claude chose this during drafting, because the emergency phrases matter more than a soft limit; it is for the developer to confirm in review.
  - **Audio**: 106 new clips. 6 `phonemes` overrides: third-tone sandhi in 你怎么了 and 大使馆, neutral 服 in 不舒服 and 哪儿不舒服 (whose 儿 also has no tone of its own), neutral 息 in 多休息, yì in 一天几次. 肚子疼 was rephrased to 这里疼, because Kokoro reads 肚 as dǔ there and that text is no Item.
  - **Pinyin**: 请帮帮我 is qǐng bāngbāng wǒ, because 帮帮 is no CEDICT entry and the validator checks each 帮 on its own.
  - **Wikivoyage** (Probleme; Problems, Going to the doctor): covered police, 我的钱包丢了, help, doctor, hospital, pharmacy, medicine, 疼, 不舒服, 发烧, 拉肚子, a phone call, plus 我迷路了 (Unit 6) and 不要 (Unit 2). Left out for now: 小偷 and 住手, 不要打扰我, 不要碰我, 紧急情况, 受伤, 生病了, cough and vomiting, body parts beyond the head, 包, insurance and prescription.
