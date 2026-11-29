import type { Item } from '../content/types.ts'

export type Tone = 1 | 2 | 3 | 4

/** One syllable of an Item, as a tone drill asks for it. */
export interface DrillSyllable {
  /** The character, e.g. `辣`; none for an authored Unit 0 drill syllable. */
  hanzi?: string
  /** Tone-marked base tone, e.g. `là`; 不 is always `bù`, 一 always `yī`. */
  pinyin: string
  tone: Tone
  /** Toneless letters + tone digit, e.g. `la4`: the syllable's audio id. */
  key: string
}

const MARKS: Record<string, string> = { a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ' }
const UNMARK = new Map<string, [string, Tone]>(
  Object.entries(MARKS).flatMap(([vowel, marked]) => [...marked].map((m, i) => [m, [vowel, (i + 1) as Tone]] as const)),
)

const INITIAL = '(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?'
const FINAL = '(?:iang|iong|uang|ang|eng|ing|ong|ian|iao|uai|uan|üan|ai|ei|ao|ou|an|en|er|ia|ie|iu|in|ua|uo|ui|un|üe|ün|ue|a|o|e|i|u|ü)'
const SYLLABLE = new RegExp(`^${INITIAL}${FINAL}$`)
/** A syllable that may end in erhua -r (zhèr, nǎr, diǎnr). */
const ERHUA_SYLLABLE = new RegExp(`^${INITIAL}${FINAL}r?$`)

/** Reads an authored drill syllable (`ma3`, `nü3`), or undefined when it is not a Pinyin syllable with a tone 1–4. */
export function drillSyllable(key: string): DrillSyllable | undefined {
  const match = /^(\p{L}+)([1-4])$/u.exec(key.normalize('NFC'))
  if (!match || !SYLLABLE.test(match[1])) return undefined
  const tone = Number(match[2]) as Tone
  return { pinyin: markTone(match[1], tone), tone, key: `${match[1]}${tone}` }
}

/** Puts `tone`'s mark on toneless letters: on a or e, on the o of ou, otherwise on the last vowel. */
export function markTone(letters: string, tone: Tone): string {
  const at = /[ae]/.exec(letters)?.index ?? (letters.includes('ou') ? letters.indexOf('ou') : lastVowel(letters))
  if (at < 0) return letters
  return letters.slice(0, at) + MARKS[letters[at]][tone - 1] + letters.slice(at + 1)
}

function lastVowel(letters: string): number {
  for (let i = letters.length - 1; i >= 0; i--) if (letters[i] in MARKS) return i
  return -1
}

/**
 * Splits tone-marked Pinyin into exactly `count` syllables, or undefined when it can't.
 * With `erhua`, a syllable may end in -r.
 */
function splitSyllables(pinyin: string, count: number, erhua = false): string[] | undefined {
  const syllable = erhua ? ERHUA_SYLLABLE : SYLLABLE
  const words = pinyin.normalize('NFC').toLowerCase().split(/[^\p{L}]+/u).filter(Boolean)
  const toneless = (s: string) => [...s].map((c) => UNMARK.get(c)?.[0] ?? c).join('')
  const split = (word: string, n: number): string[][] => {
    if (word === '') return n === 0 ? [[]] : []
    if (n === 0) return []
    const out: string[][] = []
    for (let end = Math.min(word.length, 6); end >= 1; end--) {
      const head = word.slice(0, end)
      if (!syllable.test(toneless(head)) || [...head].filter((c) => UNMARK.has(c)).length > 1) continue
      for (const rest of split(word.slice(end), n - 1)) out.push([head, ...rest])
    }
    return out
  }
  // Distribute `count` over the words, longest syllables first.
  const walk = (i: number, left: number): string[] | undefined => {
    if (i === words.length) return left === 0 ? [] : undefined
    for (let n = 1; n <= left; n++) {
      for (const syllables of split(words[i], n)) {
        const rest = walk(i + 1, left - n)
        if (rest) return [...syllables, ...rest]
      }
    }
    return undefined
  }
  return walk(0, count)
}

const HAN = /\p{Script=Han}/u

/**
 * An Item's characters paired with their syllables, or undefined when they can't be paired.
 * A 儿 after another character is erhua: it adds -r to the syllable before (在这儿停 zài zhèr tíng)
 * and has no syllable of its own. Plain splitting would get it wrong by cutting zài into zà + i.
 */
function pairSyllables(item: Pick<Item, 'hanzi' | 'pinyin'>): { chars: string[]; syllables: string[] } | undefined {
  const all = [...item.hanzi].filter((c) => HAN.test(c))
  const chars = all.filter((c, i) => !(c === '儿' && i > 0))
  if (chars.length < all.length) {
    const syllables = splitSyllables(item.pinyin, chars.length, true)
    if (syllables) return { chars, syllables }
  }
  const syllables = splitSyllables(item.pinyin, all.length)
  return syllables && { chars: all, syllables }
}

/** True for an erhua syllable (zhèr), which a drill leaves out: it is not a syllable on its own. */
const isErhua = (letters: string) => letters.length > 2 && letters.endsWith('r')

/**
 * The syllables of an Item that a tone drill can test, in their base tone: 不 and 一 are
 * written with their spoken tone (bú là) but drilled as bù and yī. Neutral-tone and erhua syllables are left out.
 */
export function drillSyllables(item: Pick<Item, 'hanzi' | 'pinyin'>): DrillSyllable[] {
  const paired = pairSyllables(item)
  if (!paired) return []
  const { chars, syllables } = paired
  return syllables.flatMap((syllable, i) => {
    const hanzi = chars[i]
    const mark = [...syllable].map((c) => UNMARK.get(c)).find(Boolean)
    if (!mark) return []
    const letters = [...syllable].map((c) => UNMARK.get(c)?.[0] ?? c).join('')
    if (isErhua(letters)) return []
    let tone = mark[1]
    if (hanzi === '不') tone = 4
    if (hanzi === '一') tone = 1
    return [{ hanzi, pinyin: markTone(letters, tone), tone, key: `${letters}${tone}` }]
  })
}

/**
 * True when two third tones meet in an Item (你好 nǐ hǎo, 可以 kěyǐ): the first is spoken
 * nearly as a second tone, though the Pinyin keeps the third.
 */
export function thirdTonesMeet(item: Pick<Item, 'hanzi' | 'pinyin'>): boolean {
  const syllables = pairSyllables(item)?.syllables ?? []
  const tones = syllables.map((s) => [...s].map((c) => UNMARK.get(c)?.[1]).find(Boolean))
  return tones.some((t, i) => t === 3 && tones[i + 1] === 3)
}

/**
 * Pairs each Han character with its Pinyin syllable, for ruby text over the characters.
 * Punctuation gets no Pinyin. When the Pinyin can't be split per character, it goes over the whole text.
 */
export function annotate(hanzi: string, pinyin: string): { text: string; pinyin?: string }[] {
  const chars = [...hanzi]
  const syllables = splitSyllables(pinyin, chars.filter((c) => HAN.test(c)).length)
  if (!syllables) return [{ text: hanzi, pinyin }]
  let k = 0
  return chars.map((c) => (HAN.test(c) ? { text: c, pinyin: syllables[k++] } : { text: c }))
}
