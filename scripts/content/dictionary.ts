/** One CEDICT reading: syllables like `zhe4`, `ge5`, `lu:4`. */
export type Reading = string[]

/** Simplified headword → every reading the dictionary lists for it. */
export type Dictionary = Map<string, Reading[]>

export interface Dictionaries {
  /** CC-CEDICT: the Pinyin reference. */
  cedict: Dictionary
  /** HanDeDict: the German reference. */
  handedict: Dictionary
}

// Traditional Simplified [pin1 yin1] /gloss/
const LINE = /^(\S+) (\S+) \[([^\]]*)\]/

/** Parses CEDICT-format text (CC-CEDICT and HanDeDict share it). */
export function parseDictionary(text: string): Dictionary {
  const dict: Dictionary = new Map()
  for (const line of text.split(/\r?\n/)) {
    if (line.startsWith('#')) continue
    const match = LINE.exec(line)
    if (!match) continue
    const [, , simplified, pinyin] = match
    const reading = pinyin.trim().toLowerCase().split(/\s+/)
    const readings = dict.get(simplified) ?? []
    if (!readings.some((r) => r.join(' ') === reading.join(' '))) readings.push(reading)
    dict.set(simplified, readings)
  }
  return dict
}
