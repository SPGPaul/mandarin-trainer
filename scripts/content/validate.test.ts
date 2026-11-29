// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { parseDictionary } from './dictionary.ts'
import { validateCourse, type RawCourse } from './validate.ts'

// Small dictionaries in the real CEDICT line format, so parsing is exercised too.
const CEDICT = `# CC-CEDICT test extract
水 水 [shui3] /water/
茶 茶 [cha2] /tea/
我 我 [wo3] /I; me/
要 要 [yao4] /to want/
要 要 [yao1] /to demand/
這個 这个 [zhe4 ge5] /this/
這 这 [zhe4] /this/
個 个 [ge4] /classifier/
這個 这个 [zhei4 ge5] /this (colloquial)/
不 不 [bu4] /no; not/
辣 辣 [la4] /hot (spicy)/
買單 买单 [mai3 dan1] /to pay the restaurant bill/
謝謝 谢谢 [xie4 xie5] /to thank/
你 你 [ni3] /you/
好 好 [hao3] /good/
你好 你好 [ni3 hao3] /hello/
`
const HANDEDICT = `# HanDeDict test extract
水 水 [shui3] /Wasser (S)/
茶 茶 [cha2] /Tee (S)/
這個 这个 [zhe4 ge5] /dies, diese, dieser/
買單 买单 [mai3 dan1] /die Rechnung bezahlen/
茶水 茶水 [cha2 shui3] /Tee; Getränk/
`

function dictionaries() {
  return { cedict: parseDictionary(CEDICT), handedict: parseDictionary(HANDEDICT) }
}

function goodCourse(): RawCourse {
  return {
    course: {
      stages: [{ stage: 1, title: 'Survival', budget: { words: 300, phrases: 150 } }],
      units: [{ id: 'food-drink', stage: 1, order: 4, title: 'Essen & Trinken' }],
    },
    items: [
      { id: 'shui', hanzi: '水', pinyin: 'shuǐ', german: 'Wasser', kind: 'word', level: 1, source: 'handedict' },
      { id: 'zhege', hanzi: '这个', pinyin: 'zhège', german: 'dieses hier', kind: 'word', level: 'travel', source: 'handedict' },
      { id: 'woyao', hanzi: '我要', pinyin: 'wǒ yào', german: 'Ich möchte …', kind: 'phrase', level: 'travel', source: 'ai' },
    ],
    lessons: [
      {
        file: 'units/food-drink/lesson-01.yaml',
        data: {
          id: 'food-drink-1',
          unit: 'food-drink',
          order: 1,
          scene: [
            { speaker: 'Kellnerin', hanzi: '水？', pinyin: 'shuǐ?', german: 'Wasser?' },
            { speaker: 'Du', learner: true, hanzi: '我要这个。', pinyin: 'wǒ yào zhège.', german: 'Ich möchte das hier.', items: ['woyao', 'zhege'] },
          ],
          newItems: ['shui', 'zhege', 'woyao'],
          sentences: [{ id: 'want-this', items: ['woyao', 'zhege'], german: 'Ich möchte das hier.' }],
        },
      },
    ],
  }
}

/** Errors for the good course plus one extra Item, introduced in its Lesson (reported as items[3]). */
function withItem(hanzi: string, pinyin: string, kind: 'word' | 'phrase' = 'phrase') {
  const raw = goodCourse()
  ;(raw.items as unknown[]).push({ id: 'x', hanzi, pinyin, german: '…', kind, level: 'travel', source: 'ai' })
  ;(raw.lessons[0].data as Record<string, any>).newItems.push('x')
  return validateCourse(raw, dictionaries()).errors
}

describe('validateCourse', () => {
  it('compiles a known-good course into stages, units, lessons and an item registry', () => {
    const result = validateCourse(goodCourse(), dictionaries())

    expect(result.errors).toEqual([])
    const course = result.course!
    expect(course.items.zhege).toMatchObject({ hanzi: '这个', pinyin: 'zhège', kind: 'word' })
    const unit = course.stages[0].units[0]
    expect(unit).toMatchObject({ id: 'food-drink', title: 'Essen & Trinken' })
    expect(unit.lessons[0]).toMatchObject({ id: 'food-drink-1', stage: 1, newItems: ['shui', 'zhege', 'woyao'] })
    expect(unit.lessons[0].scene[1]).toMatchObject({ learner: true, items: ['woyao', 'zhege'] })
  })

  describe('rejects unknown Item references', () => {
    const LESSON = 'units/food-drink/lesson-01.yaml'
    it.each<[string, (lesson: Record<string, any>) => void, string]>([
      ['new Items', (l) => l.newItems.push('cha'), 'newItems[3]'],
      ['Scene lines', (l) => (l.scene[1].items = ['woyao', 'zhe']), 'scene[1].items[1]'],
      ['tile sentences', (l) => (l.sentences[0].items = ['woyao', 'bula']), 'sentences[0].items[1]'],
      ['pinned Exercises', (l) => (l.pinned = [{ type: 'match', items: ['shui', 'maidan'] }]), 'pinned[0].items[1]'],
    ])('in %s', (_, mutate, at) => {
      const raw = goodCourse()
      mutate(raw.lessons[0].data as Record<string, any>)

      const { course, errors } = validateCourse(raw, dictionaries())

      expect(course).toBeUndefined()
      expect(errors).toEqual([{ file: LESSON, at, message: expect.stringContaining('unknown Item') }])
    })
  })

  describe('checks Pinyin against CC-CEDICT', () => {

    it.each([
      ['水', 'shuǐ', 'a single syllable'],
      ['谢谢', 'xièxie', 'a neutral tone'],
      ['我要', 'wǒyào', 'a Phrase built from several dictionary words, written joined'],
      ['不辣', 'bú là', '不 with its spoken tone before a fourth tone'],
      ['你好', 'nǐ hǎo', 'two third tones left as written'],
      ['你好！', 'Nǐ hǎo!', 'capitals and punctuation'],
    ])('accepts %s %s (%s)', (hanzi, pinyin) => {
      expect(withItem(hanzi, pinyin)).toEqual([])
    })

    it.each([
      ['水', 'shuí', 'the wrong tone'],
      ['谢谢', 'xièxiè', 'a full tone where CC-CEDICT has a neutral one'],
      ['不辣', 'bù là', '不 with its base tone before a fourth tone'],
      ['你好', 'ní hǎo', 'third-tone sandhi marked'],
      ['我要', 'wǒ', 'a missing syllable'],
    ])('rejects %s %s (%s)', (hanzi, pinyin) => {
      expect(withItem(hanzi, pinyin)).toEqual([
        { file: 'items.yaml', at: 'items[3].pinyin', message: expect.stringContaining('CC-CEDICT') },
      ])
    })

    it("reads a Word only as its own CC-CEDICT entry, not character by character", () => {
      const raw = goodCourse()
      ;(raw.items as any)[1].pinyin = 'zhègè'

      expect(validateCourse(raw, dictionaries()).errors).toEqual([
        { file: 'items.yaml', at: 'items[1].pinyin', message: expect.stringContaining('CC-CEDICT') },
      ])
    })

    it('checks Scene lines too', () => {
      const raw = goodCourse()
      ;(raw.lessons[0].data as Record<string, any>).scene[0].pinyin = 'shuì?'

      expect(validateCourse(raw, dictionaries()).errors).toEqual([
        { file: 'units/food-drink/lesson-01.yaml', at: 'scene[0].pinyin', message: expect.stringContaining('CC-CEDICT') },
      ])
    })
  })

  describe('requires every Word to be in both dictionaries', () => {
    it.each([
      ['谢谢', 'xièxie', 'HanDeDict'],
      ['茶水', 'cháshuǐ', 'CC-CEDICT'],
    ])('rejects the Word %s %s, missing from %s', (hanzi, pinyin, dictionary) => {
      expect(withItem(hanzi, pinyin, 'word')).toEqual([
        { file: 'items.yaml', at: 'items[3].hanzi', message: expect.stringContaining(`not in ${dictionary}`) },
      ])
    })

    it('does not require Phrases to be dictionary entries', () => {
      expect(withItem('不辣', 'bú là', 'phrase')).toEqual([])
    })
  })

  describe('rejects duplicate ids', () => {
    function secondLesson(raw: RawCourse, data: Record<string, unknown>) {
      raw.lessons.push({
        file: 'units/food-drink/lesson-02.yaml',
        data: {
          id: 'food-drink-2',
          unit: 'food-drink',
          order: 2,
          scene: [{ speaker: 'Du', learner: true, hanzi: '水？', pinyin: 'shuǐ?', german: 'Wasser?' }],
          newItems: [],
          ...data,
        },
      })
    }

    it.each<[string, (raw: RawCourse) => void, { file: string; at: string }]>([
      [
        'Items',
        (raw) => (raw.items as unknown[]).push({ ...(raw.items as object[])[0], german: 'Wasser (2)' }),
        { file: 'items.yaml', at: 'items[3].id' },
      ],
      [
        'Units',
        (raw) => (raw.course as any).units.push({ id: 'food-drink', stage: 1, order: 5, title: 'Nochmal' }),
        { file: 'course.yaml', at: 'units[1].id' },
      ],
      ['Lessons', (raw) => secondLesson(raw, { id: 'food-drink-1' }), { file: 'units/food-drink/lesson-02.yaml', at: 'id' }],
      [
        'tile sentences in a Lesson',
        (raw) => (raw.lessons[0].data as any).sentences.push({ id: 'want-this', items: ['shui'], german: 'Wasser.' }),
        { file: 'units/food-drink/lesson-01.yaml', at: 'sentences[1].id' },
      ],
      [
        'new Items, when an Item is introduced by two Lessons',
        (raw) => secondLesson(raw, { newItems: ['shui'] }),
        { file: 'units/food-drink/lesson-02.yaml', at: 'newItems[0]' },
      ],
    ])('among %s', (_, mutate, where) => {
      const raw = goodCourse()
      mutate(raw)

      expect(validateCourse(raw, dictionaries()).errors).toEqual([
        { ...where, message: expect.stringContaining('duplicate') },
      ])
    })
  })

  describe('rejects a Stage that introduces more Items than its budget', () => {
    it.each([
      ['words', 1, 'Stage 1 introduces 2 Words, over its budget of 1'],
      ['phrases', 0, 'Stage 1 introduces 1 Phrases, over its budget of 0'],
    ] as const)('for %s', (kind, budget, message) => {
      const raw = goodCourse()
      ;(raw.course as any).stages[0].budget[kind] = budget

      expect(validateCourse(raw, dictionaries()).errors).toEqual([
        { file: 'course.yaml', at: `stages[0].budget.${kind}`, message },
      ])
    })

    it('accepts a Stage exactly at its budget', () => {
      const raw = goodCourse()
      ;(raw.course as any).stages[0].budget = { words: 2, phrases: 1 }

      expect(validateCourse(raw, dictionaries()).errors).toEqual([])
    })
  })

  describe('Unit 0 tone Lessons', () => {
    const TONES = 'units/pinyin/lesson-01.yaml'
    function withToneLesson(lesson: Record<string, unknown> = {}): RawCourse {
      const raw = goodCourse()
      ;(raw.course as any).units.unshift({ id: 'pinyin', stage: 1, order: 0, title: 'Pinyin & Töne' })
      raw.lessons.push({
        file: TONES,
        data: { id: 'pinyin-1', unit: 'pinyin', order: 1, newItems: [], drills: { tones: ['ma1', 'nü3'], sounds: [['zhi1', 'chi1', 'shi1']] }, ...lesson },
      })
      return raw
    }

    it('accepts a Lesson without a Scene in Unit 0 (order 0), with its drills', () => {
      const result = validateCourse(withToneLesson(), dictionaries())

      expect(result.errors).toEqual([])
      const lesson = result.course!.stages[0].units.find((u) => u.id === 'pinyin')!.lessons[0]
      expect(lesson).toMatchObject({ scene: [], drills: { tones: ['ma1', 'nü3'], sounds: [['zhi1', 'chi1', 'shi1']] } })
      expect(result.course!.stages[0].units[1].lessons[0].drills).toEqual({ tones: [], sounds: [] })
    })

    it('rejects a Lesson without a Scene outside Unit 0', () => {
      const raw = goodCourse()
      delete (raw.lessons[0].data as any).scene

      expect(validateCourse(raw, dictionaries()).errors).toEqual([
        { file: 'units/food-drink/lesson-01.yaml', at: 'scene', message: expect.stringContaining('needs a Scene') },
      ])
    })

    it.each<[string, Record<string, unknown>, string, string]>([
      ['a tone drill that is no Pinyin syllable', { tones: ['ma1', 'mx2'], sounds: [] }, 'drills.tones[1]', 'not a Pinyin syllable'],
      ['a tone drill without a tone 1–4', { tones: ['ma5'], sounds: [] }, 'drills.tones[0]', 'not a Pinyin syllable'],
      ['a sound drill that is no Pinyin syllable', { tones: [], sounds: [['zhi1', 'chy1']] }, 'drills.sounds[0][1]', 'not a Pinyin syllable'],
      ['a sound set of one syllable', { tones: [], sounds: [['zhi1']] }, 'drills.sounds[0]', 'at least 2'],
      ['a sound set with a syllable twice', { tones: [], sounds: [['zhi1', 'zhi1']] }, 'drills.sounds[0][1]', 'duplicate'],
    ])('rejects %s', (_, drills, at, message) => {
      expect(validateCourse(withToneLesson({ drills }), dictionaries()).errors).toEqual([
        { file: TONES, at, message: expect.stringContaining(message) },
      ])
    })
  })

  describe('rejects content that breaks the schema', () => {
    const LESSON = 'units/food-drink/lesson-01.yaml'
    it.each<[string, (raw: RawCourse) => void, { file: string; at: string; message: string }]>([
      ['a missing field', (raw) => delete (raw.items as any)[0].german, { file: 'items.yaml', at: 'items[0].german', message: 'required' }],
      ['an unknown kind', (raw) => ((raw.items as any)[0].kind = 'sentence'), { file: 'items.yaml', at: 'items[0].kind', message: 'must be one of' }],
      ['an unknown level', (raw) => ((raw.items as any)[0].level = 7), { file: 'items.yaml', at: 'items[0].level', message: 'must be one of' }],
      ['a misspelt field', (raw) => ((raw.items as any)[0].pinyn = 'shuǐ'), { file: 'items.yaml', at: 'items[0].pinyn', message: 'unknown field' }],
      ['a Stage that does not exist', (raw) => ((raw.course as any).units[0].stage = 3), { file: 'course.yaml', at: 'units[0].stage', message: 'must be one of' }],
      ['a Scene line without speaker', (raw) => delete (raw.lessons[0].data as any).scene[0].speaker, { file: LESSON, at: 'scene[0].speaker', message: 'required' }],
      ['an unknown pinned Exercise type', (raw) => ((raw.lessons[0].data as any).pinned = [{ type: 'quiz', items: ['shui'] }]), { file: LESSON, at: 'pinned[0].type', message: 'must be one of' }],
      ['a tile sentence without Items', (raw) => ((raw.lessons[0].data as any).sentences[0].items = []), { file: LESSON, at: 'sentences[0].items', message: 'at least one' }],
      ['a Lesson in an unknown Unit', (raw) => ((raw.lessons[0].data as any).unit = 'drinks'), { file: LESSON, at: 'unit', message: 'unknown Unit' }],
    ])('%s', (_, mutate, error) => {
      const raw = goodCourse()
      mutate(raw)

      expect(validateCourse(raw, dictionaries()).errors).toEqual([{ ...error, message: expect.stringContaining(error.message) }])
    })
  })
})
