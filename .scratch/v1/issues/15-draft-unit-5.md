# 15: Draft Unit 5 Shopping & paying

**What to build:** Claude drafts Unit 5 (Shopping & paying) in one Claude Code session, following the drafting guide `content/DRAFTING.md` the way Unit 1 was drafted. Scenario: shops and markets, sizes and colours, paying with WeChat Pay and Alipay (扫码), cash and cards.

**Blocked by:** 11 Draft Unit 1 and the drafting workflow

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md)

- [x] The Unit is in `content/course.yaml` and its Lessons are in `content/units/05-shopping-paying/`; about 6–7 Lessons, each with a Scene and 6–8 new Items
- [x] About 35 Words and 18 Phrases (the budget row in `content/DRAFTING.md`), the Wikivoyage checklist for the scenario covered
- [x] All Lessons validate, `npm run content:dicts` and `npm run audio` are run, with pronunciation overrides where Kokoro reads a tone wrong

## Comments

- 2026-11-29: Done.
  - **Unit 5** (`content/units/05-shopping-paying/`, unit id `shopping`, title Einkaufen & Bezahlen): 7 Lessons, each with a Scene, 7–8 new Items and 4–5 tile sentences: Gibt es hier Zahnpasta? (kleiner Laden, Tüte, 就这些, 不用了), Ich schaue nur (Kleiderladen, 随便看看, anprobieren), Welche Farbe? (T-Shirt-Stand, 有没有, fünf Farben), Zu klein, zu groß (Schuhgeschäft, Größe mit 几号), Mit Alipay zahlen (支付宝, 我扫你/你扫我, 没电了, 充电宝), Kann ich mit Karte zahlen? (刷卡, ausländische Kreditkarte, 只收现金, 发票), Geld wechseln (Bank, Euro in Renminbi, Wechselkurs, Pass, 签字, 取钱).
  - **From Unit 4**: 支付宝 and 刷卡 are in Lessons 5 and 6; 扫码, 微信 and 现金 are reused.
  - **Budget**: 35 Words + 18 Phrases (53 Items). 23 are travel extras, mostly the Phrases: shop talk like 还要别的吗, 我扫你 or 没电了 is not on HSK 3.0.
  - **Audio**: 177 new clips. 9 Items got `phonemes` overrides, checked with Kokoro's G2P: 不用了 (bù → bú), 衣服, 漂亮, 随便看看 (neutral tones), 给我看看 (sandhi and neutral 看), 我扫你, 你扫我, 我想换钱 (third-tone sandhi), 汇率是多少 (neutral 少). As in Unit 4, no line has 一 before a measure word (大一点的 is an Item, and Kokoro reads its yì correctly). Lesson 2 ends with 太贵了！不要了。 instead of 我再看看, because that 看看 is no Item and Kokoro reads it with a fourth tone.
  - **Wikivoyage** (Einkaufen, Geld, Farben; Shopping, Money, Colours): covered 多少钱/太贵了/便宜 (Unit 2), 我要, 没有, 袋子, 牙膏, 牙刷, 信用卡, 付, 现金, 换钱, 汇率是多少, 零钱 (Unit 2), 有没有, 颜色 with red/black/white/blue/green, plus mobile payment, which both pages miss. Left out for now: other toiletries (soap, shampoo, tampons, razor, sunscreen), medicine (for Unit 9), postcards and stamps, books and newspapers, batteries, grey/yellow/orange/purple/brown, 尺码 and 大号/中号/小号, debit card, traveller's cheques, overseas shipping.
