import { createHash } from 'node:crypto'
import type { Course, Item } from '../../src/content/types.ts'
import { drillSyllable, drillSyllables, type DrillSyllable } from '../../src/lesson/pinyin.ts'

/**
 * A piece of a clip: Hanzi for Kokoro to read, phonemes it speaks as given, or one Pinyin
 * syllable with a tone digit (`la4`) that render.py turns into phonemes, so its tone is forced.
 */
export type Segment = { text: string } | { text: string; phonemes: string } | { text: string; pinyin: string }

/** One audio file to exist under audio/. */
export interface Clip {
  /** `<hash of text + phonemes>.mp3` */
  file: string
  text: string
  segments: Segment[]
}

/** How the app finds audio: ids → file names under audio/. */
export interface AudioManifest {
  /** Item id → clip */
  items: Record<string, string>
  /** Lesson id → one clip per Scene line, in order */
  lines: Record<string, string[]>
  /** Lesson id → tile sentence id → clip */
  sentences: Record<string, Record<string, string>>
  /** Tone-drill syllable in its base tone (`la4`) → clip of it spoken alone */
  syllables: Record<string, string>
}

export interface AudioPlan {
  clips: Clip[]
  manifest: AudioManifest
}

function clip(text: string, segments: Segment[]): Clip {
  const hash = createHash('sha256').update(JSON.stringify({ text, segments })).digest('hex')
  return { file: `${hash.slice(0, 16)}.mp3`, text, segments }
}

/**
 * Splits free text so that every occurrence of an overridden Item's Hanzi is spoken from its
 * phonemes. Longer Hanzi win over shorter ones that start at the same place.
 */
function segmentText(text: string, overrides: Item[]): Segment[] {
  const byLength = [...overrides].sort((a, b) => b.hanzi.length - a.hanzi.length)
  const segments: Segment[] = []
  let plain = ''
  for (let i = 0; i < text.length; ) {
    const item = byLength.find((o) => text.startsWith(o.hanzi, i))
    if (item) {
      if (plain) segments.push({ text: plain })
      plain = ''
      segments.push({ text: item.hanzi, phonemes: item.phonemes! })
      i += item.hanzi.length
    } else {
      plain += text[i]
      i += 1
    }
  }
  if (plain) segments.push({ text: plain })
  return segments
}

function itemSegment(item: Item): Segment {
  return item.phonemes ? { text: item.hanzi, phonemes: item.phonemes } : { text: item.hanzi }
}

/** Joins neighbouring plain-text segments, so Kokoro reads them as one phrase. */
function merge(segments: Segment[]): Segment[] {
  const merged: Segment[] = []
  for (const segment of segments) {
    const last = merged.at(-1)
    if (last && !('phonemes' in last) && !('phonemes' in segment)) last.text += segment.text
    else merged.push({ ...segment })
  }
  return merged
}

/** Lists every clip the Course needs and the manifest that points to them. */
export function planAudio(course: Course): AudioPlan {
  const clips = new Map<string, Clip>()
  const manifest: AudioManifest = { items: {}, lines: {}, sentences: {}, syllables: {} }
  const add = (text: string, segments: Segment[]) => {
    const c = clip(text, segments)
    clips.set(c.file, c)
    return c.file
  }

  const addSyllable = (syllable: DrillSyllable) => {
    manifest.syllables[syllable.key] ??= add(syllable.pinyin, [{ text: syllable.pinyin, pinyin: syllable.key }])
  }

  const items = Object.values(course.items)
  const overrides = items.filter((item) => item.phonemes)
  for (const item of items) {
    manifest.items[item.id] = add(item.hanzi, [itemSegment(item)])
    drillSyllables(item).forEach(addSyllable)
  }

  const lessons = course.stages.flatMap((s) => s.units.flatMap((u) => u.lessons))
  for (const lesson of lessons) {
    for (const key of [...lesson.drills.tones, ...lesson.drills.sounds.flat()]) {
      const syllable = drillSyllable(key)
      if (syllable) addSyllable(syllable)
    }
    if (lesson.scene.length > 0) {
      manifest.lines[lesson.id] = lesson.scene.map((line) => add(line.hanzi, segmentText(line.hanzi, overrides)))
    }
    if (lesson.sentences.length > 0) {
      manifest.sentences[lesson.id] = Object.fromEntries(
        lesson.sentences.map((sentence) => {
          const words = sentence.items.map((id) => course.items[id])
          return [sentence.id, add(words.map((w) => w.hanzi).join(''), merge(words.map(itemSegment)))]
        }),
      )
    }
  }
  return { clips: [...clips.values()], manifest }
}
