// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Course, Item, Lesson } from '../../src/content/types.ts'
import { planAudio } from './plan.ts'

const ITEMS: Item[] = [
  { id: 'cha', hanzi: '茶', pinyin: 'chá', german: 'Tee', kind: 'word', level: 1, source: 'handedict' },
  { id: 'woyao', hanzi: '我要', pinyin: 'wǒ yào', german: 'Ich möchte …', kind: 'phrase', level: 'travel', source: 'ai' },
  {
    id: 'bula',
    hanzi: '不辣',
    pinyin: 'bú là',
    german: 'nicht scharf',
    kind: 'phrase',
    level: 'travel',
    source: 'ai',
    phonemes: 'pu↗la↘',
  },
]

function lesson(overrides: Partial<Lesson> = {}): Lesson {
  return {
    id: 'food-drink-1',
    unit: 'food-drink',
    stage: 1,
    order: 1,
    scene: [],
    newItems: [],
    sentences: [],
    pinned: [],
    drills: { tones: [], sounds: [] },
    ...overrides,
  }
}

function course(lessons: Lesson[] = [], items: Item[] = ITEMS): Course {
  return {
    items: Object.fromEntries(items.map((item) => [item.id, item])),
    stages: [{ stage: 1, title: 'Survival', units: [{ id: 'food-drink', stage: 1, order: 4, title: 'Essen', lessons }] }],
  }
}

const MP3 = /^[0-9a-f]{16}\.mp3$/

describe('planAudio', () => {
  it('gives every Item a clip spoken from its Hanzi, found through the manifest', () => {
    const { clips, manifest } = planAudio(course())

    const file = manifest.items.cha
    expect(file).toMatch(MP3)
    expect(clips.find((c) => c.file === file)).toMatchObject({ text: '茶', segments: [{ text: '茶' }] })
  })

  it('speaks an Item with a phoneme override from its phonemes (不辣 as bú là)', () => {
    const { clips, manifest } = planAudio(course())

    expect(clips.find((c) => c.file === manifest.items.bula)!.segments).toEqual([{ text: '不辣', phonemes: 'pu↗la↘' }])
  })

  it('gives every Scene line a clip, with an override applied inside the line', () => {
    const scene = [
      { speaker: 'Kellnerin', learner: false, hanzi: '辣吗？', pinyin: 'là ma?', german: 'Scharf?', items: [] },
      { speaker: 'Du', learner: true, hanzi: '不辣，我要茶。', pinyin: 'bú là, wǒ yào chá.', german: 'Nicht scharf, ich möchte Tee.', items: ['bula'] },
    ]
    const { clips, manifest } = planAudio(course([lesson({ scene })]))

    const [first, second] = manifest.lines['food-drink-1'].map((file) => clips.find((c) => c.file === file))
    expect(first).toMatchObject({ text: '辣吗？', segments: [{ text: '辣吗？' }] })
    expect(second).toMatchObject({
      text: '不辣，我要茶。',
      segments: [{ text: '不辣', phonemes: 'pu↗la↘' }, { text: '，我要茶。' }],
    })
  })

  it("gives every tile sentence a clip of its Items' Hanzi in order, overrides included", () => {
    const sentences = [
      { id: 'want-tea', items: ['woyao', 'cha'], german: 'Ich möchte Tee.' },
      { id: 'tea-not-spicy', items: ['cha', 'bula'], german: 'Tee, nicht scharf.' },
    ]
    const { clips, manifest } = planAudio(course([lesson({ sentences })]))

    const sentence = (id: string) => clips.find((c) => c.file === manifest.sentences['food-drink-1'][id])
    expect(sentence('want-tea')).toMatchObject({ text: '我要茶', segments: [{ text: '我要茶' }] })
    expect(sentence('tea-not-spicy')).toMatchObject({
      text: '茶不辣',
      segments: [{ text: '茶' }, { text: '不辣', phonemes: 'pu↗la↘' }],
    })
  })

  it('gives every toned syllable of an Item a clip of that syllable alone, forced to its tone through Pinyin', () => {
    const { clips, manifest } = planAudio(course())

    const syllable = (key: string) => clips.find((c) => c.file === manifest.syllables[key])
    expect(syllable('cha2')).toMatchObject({ text: 'chá', segments: [{ text: 'chá', pinyin: 'cha2' }] })
    expect(syllable('wo3')).toMatchObject({ text: 'wǒ', segments: [{ text: 'wǒ', pinyin: 'wo3' }] })
    expect(syllable('yao4')).toMatchObject({ text: 'yào', segments: [{ text: 'yào', pinyin: 'yao4' }] })
  })

  it('speaks a drill syllable in its base tone: 不 in 不辣 (bú là) as bù', () => {
    const { manifest } = planAudio(course())

    expect(Object.keys(manifest.syllables).sort()).toEqual(['bu4', 'cha2', 'la4', 'wo3', 'yao4'])
  })

  it("gives every syllable of a tone Lesson's drills a clip alone, forced to its tone through Pinyin, shared with Items", () => {
    const drills = { tones: ['ma3', 'cha2'], sounds: [['zhi1', 'chi1', 'shi1'], ['nü3', 'nu3']] }
    const { clips, manifest } = planAudio(course([lesson({ drills })]))

    const syllable = (key: string) => clips.find((c) => c.file === manifest.syllables[key])
    expect(syllable('ma3')).toMatchObject({ text: 'mǎ', segments: [{ text: 'mǎ', pinyin: 'ma3' }] })
    expect(syllable('nü3')).toMatchObject({ text: 'nǚ', segments: [{ text: 'nǚ', pinyin: 'nü3' }] })
    for (const key of ['zhi1', 'chi1', 'shi1', 'nu3']) expect(syllable(key)).toBeDefined()
    expect(clips.filter((c) => c.text === 'chá')).toHaveLength(1)
  })

  it('gives no drill clip to a neutral-tone syllable, and one clip to a syllable shared by Items', () => {
    const items: Item[] = [
      ...ITEMS,
      { id: 'zhege', hanzi: '这个', pinyin: 'zhège', german: 'dieses hier', kind: 'word', level: 'travel', source: 'handedict' },
      { id: 'hecha', hanzi: '喝茶', pinyin: 'hē chá', german: 'Tee trinken', kind: 'phrase', level: 'travel', source: 'ai' },
    ]
    const { clips, manifest } = planAudio(course([], items))

    expect(Object.keys(manifest.syllables)).toContain('zhe4')
    expect(Object.keys(manifest.syllables)).not.toContain('ge5')
    expect(clips.filter((c) => c.text === 'chá')).toHaveLength(1)
  })

  it('drills the syllables around an erhua syllable but not the erhua one (在这儿停 zài zhèr tíng)', () => {
    const items: Item[] = [
      { id: 'zaizherting', hanzi: '在这儿停', pinyin: 'zài zhèr tíng', german: 'hier halten', kind: 'phrase', level: 'travel', source: 'ai' },
    ]
    const { manifest } = planAudio(course([], items))

    expect(Object.keys(manifest.syllables).sort()).toEqual(['ting2', 'zai4'])
  })

  it('names clips by text + phonemes: the same audio is one file, a changed override is a new one', () => {
    const sentences = [{ id: 'just-tea', items: ['cha'], german: 'Tee.' }]
    const before = planAudio(course([lesson({ sentences })]))

    expect(before.manifest.sentences['food-drink-1']['just-tea']).toBe(before.manifest.items.cha)
    expect(before.clips.filter((c) => c.text === '茶')).toHaveLength(1)
    expect(planAudio(course([lesson({ sentences })])).manifest).toEqual(before.manifest)

    const reread = ITEMS.map((item) => (item.id === 'bula' ? { ...item, phonemes: 'pu↘la↘' } : item))
    const after = planAudio(course([lesson({ sentences })], reread))
    expect(after.manifest.items.bula).not.toBe(before.manifest.items.bula)
    expect(after.manifest.items.cha).toBe(before.manifest.items.cha)
  })
})
