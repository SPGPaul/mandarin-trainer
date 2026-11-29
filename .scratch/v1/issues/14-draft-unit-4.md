# 14: Draft Unit 4 Food & drink

**What to build:** Claude drafts Unit 4 (Food & drink) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: ordering in restaurants and street food, drinks, dietary wishes (不辣, no meat), paying the bill. The sample Lesson `units/04-food-drink/lesson-01.yaml` already exists; keep it as Lesson 1 and build the rest around it.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/04-food-drink/`; about 9–10 Lessons, each with a Scene and 6–8 new Items
- [x] About 55 Words and 25 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 4** (`content/units/04-food-drink/`, unit id `food-drink`, title Essen & Trinken): 10 Lessons. Lesson 1 is the existing sample (6 new Items). Lessons 2–10 each have a Scene, 8 new Items and 4–5 tile sentences: Einen Tisch, bitte (Ankommen im Restaurant), Am Nudelstand (Straßenstand, hier essen oder 打包), Kein Fleisch, bitte (我不吃肉, 我吃素), Nicht so scharf (微辣, kein Koriander, kein Glutamat, Erdnussallergie), Etwas zu trinken (Café mit Wang Li), Frühstück am Straßenstand (包子, 豆浆, 粥), Guten Appetit! (Stäbchen, Löffel, 干杯), Was empfehlt ihr? (特色菜, 烤鸭), Zahlen, bitte (结账, 扫码, 现金, 请客, 分开付).
  - **Budget**: 55 Words + 23 Phrases (78 Items). 31 of them are travel extras, more than a third, because much food vocabulary (猪肉, 牛肉, 服务员, 面条 …) is not on HSK 3.0 as its own headword.
  - **Audio**: Kokoro overrides for 老板, 扫码 (third-tone sandhi), 不好意思 and 没关系 (neutral tone; 没关系 is from Unit 1, so its audio was regenerated). Kokoro reads 一 before a measure word (一杯, 一瓶, 一碗, 一下) as yī; this cannot be fixed by an Item override, so those lines use 两 or are rephrased.
  - **Wikivoyage gaps** (left for later): knife, fork, salt, pepper, soy sauce, wine, 白酒, fruit, bread, salad, milk, 午饭, lamb, duck on its own, 清真, English menu, alcohol served, 我吃完了 (吃饱了 instead). 支付宝 and 刷卡 are left for Unit 5.
