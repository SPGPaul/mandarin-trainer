import type { Dictionary } from './dictionary.ts'

const MARKS: Record<string, string> = {
  a: 'āáǎà',
  e: 'ēéěè',
  i: 'īíǐì',
  o: 'ōóǒò',
  u: 'ūúǔù',
  ü: 'ǖǘǚǜ',
}

interface Syllable {
  /** Tone-marked, e.g. `zhè`, `ge`. */
  text: string
  /** 1–4, or 5 for the neutral tone. */
  tone: number
}

/** `lu:4` → { text: 'lǜ', tone: 4 }. Returns undefined for anything that isn't a Pinyin syllable. */
function parseSyllable(numbered: string): Syllable | undefined {
  const match = /^([a-z:ü]+)([1-5])?$/.exec(numbered.replace(/u:|v/g, 'ü'))
  if (!match) return undefined
  const [, letters, toneDigit] = match
  const tone = toneDigit ? Number(toneDigit) : 5
  if (tone === 5) return { text: letters, tone }
  const vowel = /[ae]/.exec(letters)?.[0] ?? (letters.includes('ou') ? 'o' : [...letters].reverse().find((c) => c in MARKS))
  if (!vowel) return { text: letters, tone }
  const at = vowel === 'o' && letters.includes('ou') ? letters.indexOf('ou') : letters.lastIndexOf(vowel)
  return { text: letters.slice(0, at) + MARKS[vowel][tone - 1] + letters.slice(at + 1), tone }
}

/** Which tones may follow a syllable, and whether it may end the text. */
interface NextRule {
  tones: number[]
  atEnd: boolean
}

/** The spellings allowed for one syllable: the spoken tone for 不 and 一, as written otherwise. */
function spellings(char: string | undefined, syllable: Syllable): { text: string; next?: NextRule }[] {
  if (char === '不' && syllable.tone === 4) {
    return [
      { text: 'bù', next: { tones: [1, 2, 3, 5], atEnd: true } },
      { text: 'bú', next: { tones: [4], atEnd: false } },
    ]
  }
  if (char === '一' && syllable.tone === 1) {
    // Plain yī stays allowed: ordinals, counting and the end of a word keep the base tone.
    return [
      { text: 'yī' },
      { text: 'yí', next: { tones: [4], atEnd: false } },
      { text: 'yì', next: { tones: [1, 2, 3], atEnd: false } },
    ]
  }
  return [{ text: syllable.text }]
}

const HAN = /\p{Script=Han}/u

export function hanOnly(text: string): string {
  return [...text].filter((c) => HAN.test(c)).join('')
}

function lettersOnly(pinyin: string): string {
  return [...pinyin.normalize('NFC').toLowerCase()].filter((c) => /\p{L}/u.test(c)).join('')
}

/** Han characters that no dictionary headword covers, so their Pinyin can't be checked. */
export function uncoveredChars(hanzi: string, dict: Dictionary): string[] {
  const chars = [...hanOnly(hanzi)]
  const covered = new Array<boolean>(chars.length).fill(false)
  for (let i = 0; i < chars.length; i++) {
    for (let j = i + 1; j <= chars.length; j++) {
      if (dict.has(chars.slice(i, j).join(''))) covered.fill(true, i, j)
    }
  }
  return chars.filter((_, i) => !covered[i])
}

/**
 * Whether `pinyin` is a valid reading of `hanzi`: the text is split into CC-CEDICT
 * headwords in any way, each read as CC-CEDICT lists it, with the spoken tone for 不 and 一.
 * Spaces, capitals and punctuation are ignored, and third-tone sandhi is not marked.
 */
export function matchesCedict(hanzi: string, pinyin: string, cedict: Dictionary): boolean {
  const chars = [...hanOnly(hanzi)]
  const target = lettersOnly(pinyin)
  const seen = new Set<string>()

  // Tries to read chars[i..] as target[j..], where `rule` restricts the next syllable's tone.
  function readFrom(i: number, j: number, rule: NextRule | undefined): boolean {
    if (i === chars.length) return j === target.length && (rule?.atEnd ?? true)
    const key = `${i}:${j}:${rule ? rule.tones.join('') + rule.atEnd : ''}`
    if (seen.has(key)) return false
    seen.add(key)
    for (let end = chars.length; end > i; end--) {
      for (const reading of cedict.get(chars.slice(i, end).join('')) ?? []) {
        const syllables = reading.map(parseSyllable)
        if (syllables.some((s) => s === undefined)) continue
        const wordChars = syllables.length === end - i ? chars.slice(i, end) : []
        if (readWord(syllables as Syllable[], wordChars, end, 0, j, rule)) return true
      }
    }
    return false
  }

  function readWord(
    syllables: Syllable[],
    wordChars: string[],
    end: number,
    k: number,
    j: number,
    rule: NextRule | undefined,
  ): boolean {
    if (k === syllables.length) return readFrom(end, j, rule)
    const syllable = syllables[k]
    if (rule && !rule.tones.includes(syllable.tone)) return false
    return spellings(wordChars[k], syllable).some(
      ({ text, next }) => target.startsWith(text, j) && readWord(syllables, wordChars, end, k + 1, j + text.length, next),
    )
  }

  return chars.length > 0 && readFrom(0, 0, undefined)
}
