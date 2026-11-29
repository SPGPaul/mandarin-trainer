# 20: Learn before practice

**What to build:** Every Lesson gets a short "Kennenlernen" part between the Scene and the Exercises, so the Learner meets what is asked before being asked and doesn't have to guess. It is generated from the Lesson, with no new content fields:
- every new Item as a card, one after the other (characters with Pinyin, German, audio that plays on the way in and can be replayed)
- in a tone Lesson (Unit 0): one card for the four tones, with a short description of each (1 high and level, 2 rising, 3 low, 4 falling) and the Lesson's drill syllables grouped by tone, tap to hear; one card with the Lesson's sound sets side by side, tap to compare

Review sessions and review Items mixed into a Lesson get no cards: the Learner knows them already. The cards take no answer, earn nothing and grade nothing.

**Blocked by:** 05 Play a Lesson, 10 Unit 0 Pinyin & tones

**Status:** done

Spec: [Mandarin trip trainer v1](../spec.md) (the developer's addition after 07; it extends the Lesson shape Scene → Practice → missed once → Role-play to Scene → Learn → Practice → missed once → Role-play)

- [x] Engine tests: the Learn steps come after the Scene and before the first Exercise, one per new Item in order; a tone Lesson has a tones card and a sounds card; review sessions and mixed-in review Items have none
- [x] UI test against the fake: the cards show and play the Item, "Weiter" moves on, and the Lesson still plays to its end screen
- [x] The Playwright tests still play the sample Lesson and a review session to the end

## Comments

- 2026-11-29: Done. No migration and no content changes.
  - **Engine**: a new step `{ type: 'learn', card }` with `LearnCard` = `item` | `tones` (the Lesson's drill syllables, each once, ordered by tone) | `sounds` (its sets of similar syllables). The order is Scene → tones → sounds → one card per new Item (in `newItems` order) → Exercises. A card takes no answer (`answer` throws) and grades nothing. `startReview` and the mixed-in review Items add no cards. An Item card counts for the third-tone sandhi hint, so 可以 in pinyin-4 now gets the hint on its card.
  - **UI** (`src/pages/lesson/LearnView.tsx`): "Neues Wort" / "Neue Phrase" with Ruby, German and 🔊. The Item plays when its card comes up: from the "Weiter" tap that leads there, so iOS allows it. "Die vier Töne" has a short description for each tone, with the Lesson's syllables as buttons to hear. "Ähnliche Laute" shows each set as a row of buttons. The footer shows "Weiter" instead of "Prüfen".
  - **Tests**: engine (6 new, 3 adapted to the new order), UI against the fake (3: Item cards with audio up to the first Exercise, the tones card, the sounds card). The play loops in the UI and e2e tests step past cards. The Playwright helper `playToEnd` waits for an end screen, Check or Weiter before acting.
  - A sample Lesson gets about 6–8 more taps. A tone Lesson gets 1–2 cards.
