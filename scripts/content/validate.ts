import type { Course, Item, Lesson, Stage, StageNumber, Unit } from '../../src/content/types.ts'
import { drillSyllable } from '../../src/lesson/pinyin.ts'
import type { Dictionaries, Dictionary } from './dictionary.ts'
import { matchesCedict, uncoveredChars } from './pinyin.ts'
import { boolean, integer, list, object, oneOf, optional, string, type Schema } from './schema.ts'

/** The parsed YAML, before validation. */
export interface RawCourse {
  /** content/course.yaml */
  course: unknown
  /** content/items.yaml */
  items: unknown
  /** content/units/<unit>/lesson-NN.yaml, with the path relative to content/ */
  lessons: { file: string; data: unknown }[]
}

export interface ContentError {
  /** Path relative to content/. */
  file: string
  /** Where in the file, e.g. `items[3].pinyin`. */
  at: string
  message: string
}

export type ValidationResult =
  | { course: Course; errors: [] }
  | { course: undefined; errors: ContentError[] }

const STAGES = [1, 2] as const
const LEVELS = [1, 2, 3, 4, 5, 6, '7-9', 'travel'] as const
const EXERCISE_TYPES = ['listen', 'tone', 'tiles-zh', 'tiles-de', 'match'] as const
const itemIds = list(string)

const courseSchema = object({
  stages: list(
    object({
      stage: oneOf(STAGES),
      title: string,
      budget: object({ words: integer, phrases: integer }),
    }),
    { min: 1 },
  ),
  units: list(object({ id: string, stage: oneOf(STAGES), order: integer, title: string })),
})

const itemsSchema = list(
  object({
    id: string,
    hanzi: string,
    pinyin: string,
    german: string,
    kind: oneOf(['word', 'phrase']),
    level: oneOf(LEVELS),
    source: string,
    phonemes: optional(string),
  }),
)

const lessonSchema = object({
  id: string,
  unit: string,
  order: integer,
  title: optional(string),
  scene: optional(
    list(
      object({
        speaker: string,
        learner: optional(boolean),
        hanzi: string,
        pinyin: string,
        german: string,
        items: optional(itemIds),
      }),
    ),
  ),
  newItems: itemIds,
  sentences: optional(list(object({ id: string, items: list(string, { min: 1 }), german: string }))),
  pinned: optional(list(object({ type: oneOf(EXERCISE_TYPES), items: list(string, { min: 1 }) }))),
  drills: optional(object({ tones: optional(list(string)), sounds: optional(list(list(string, { min: 2 }))) })),
})

/** The Unit at this place in the path is Unit 0 (Pinyin & tones): its tone Lessons have no Scene. */
const UNIT_0_ORDER = 0

interface CourseFile {
  stages: { stage: StageNumber; title: string; budget: { words: number; phrases: number } }[]
  units: Omit<Unit, 'lessons'>[]
}

interface LessonFile {
  id: string
  unit: string
  order: number
  title?: string
  scene?: (Omit<Lesson['scene'][number], 'learner' | 'items'> & { learner?: boolean; items?: string[] })[]
  newItems: string[]
  sentences?: Lesson['sentences']
  pinned?: Lesson['pinned']
  drills?: Partial<Lesson['drills']>
}

function pinyinError(hanzi: string, pinyin: string, cedict: Dictionary): string | undefined {
  if (matchesCedict(hanzi, pinyin, cedict)) return undefined
  const missing = uncoveredChars(hanzi, cedict)
  const why = missing.length > 0 ? ` (${missing.join('')} is not in the CC-CEDICT extract; run \`npm run content:dicts\`)` : ''
  return `Pinyin "${pinyin}" does not match CC-CEDICT for ${hanzi}${why}`
}

/** Reports every id seen before, under the given label. */
function uniqueness(errors: ContentError[], label: string) {
  const seen = new Set<string>()
  return (id: string, file: string, at: string) => {
    if (seen.has(id)) errors.push({ file, at, message: `duplicate ${label} "${id}"` })
    seen.add(id)
  }
}

/**
 * Validates the parsed content YAML and compiles it into the Course the app imports.
 * Schema errors are reported first; the content rules (references, Pinyin, dictionaries,
 * duplicates, Stage budgets) only run on well-formed content.
 */
export function validateCourse(raw: RawCourse, dicts: Dictionaries): ValidationResult {
  const errors: ContentError[] = []
  const check = (schema: Schema, value: unknown, file: string, at = '') =>
    schema(value, at, (at, message) => errors.push({ file, at, message }))
  check(courseSchema, raw.course, 'course.yaml')
  check(itemsSchema, raw.items, 'items.yaml', 'items')
  for (const { file, data } of raw.lessons) check(lessonSchema, data, file)
  if (errors.length > 0) return { course: undefined, errors }

  const courseFile = raw.course as CourseFile
  const lessonFiles = raw.lessons as { file: string; data: LessonFile }[]

  // Items
  const items: Record<string, Item> = {}
  const itemId = uniqueness(errors, 'Item id')
  ;(raw.items as Item[]).forEach((item, i) => {
    const at = `items[${i}]`
    itemId(item.id, 'items.yaml', `${at}.id`)
    items[item.id] ??= { ...item }
    // A Word is read only as its own entry (银行 yínháng, not 银 + 行 yínxíng); a Phrase may be split into words.
    const reference = item.kind === 'word' && dicts.cedict.has(item.hanzi)
      ? new Map([[item.hanzi, dicts.cedict.get(item.hanzi)!]])
      : dicts.cedict
    const pinyin = pinyinError(item.hanzi, item.pinyin, reference)
    if (pinyin) errors.push({ file: 'items.yaml', at: `${at}.pinyin`, message: pinyin })
    if (item.kind === 'word') {
      const missing = [
        ...(dicts.cedict.has(item.hanzi) ? [] : ['CC-CEDICT']),
        ...(dicts.handedict.has(item.hanzi) ? [] : ['HanDeDict']),
      ]
      if (missing.length > 0) {
        errors.push({
          file: 'items.yaml',
          at: `${at}.hanzi`,
          message: `Word ${item.hanzi} is not in ${missing.join(' or ')} (if it is new, run \`npm run content:dicts\`)`,
        })
      }
    }
  })

  // Units
  const unitId = uniqueness(errors, 'Unit id')
  const units = new Map<string, Unit>()
  courseFile.units.forEach((u, i) => {
    unitId(u.id, 'course.yaml', `units[${i}].id`)
    if (!units.has(u.id)) units.set(u.id, { ...u, lessons: [] })
  })

  // Lessons
  const lessonId = uniqueness(errors, 'Lesson id')
  const introduced = uniqueness(errors, 'new Item (already introduced by another Lesson)')
  for (const { file, data } of lessonFiles) {
    const checkRefs = (ids: string[], at: string) =>
      ids.forEach((id, i) => {
        if (!(id in items)) errors.push({ file, at: `${at}[${i}]`, message: `unknown Item "${id}"` })
      })
    lessonId(data.id, file, 'id')
    const unit = units.get(data.unit)
    if (!unit) errors.push({ file, at: 'unit', message: `unknown Unit "${data.unit}"` })

    const lesson: Lesson = {
      id: data.id,
      unit: data.unit,
      stage: unit?.stage ?? 1,
      order: data.order,
      ...(data.title !== undefined && { title: data.title }),
      scene: (data.scene ?? []).map((line) => ({ ...line, learner: line.learner ?? false, items: line.items ?? [] })),
      newItems: data.newItems,
      sentences: data.sentences ?? [],
      pinned: data.pinned ?? [],
      drills: { tones: data.drills?.tones ?? [], sounds: data.drills?.sounds ?? [] },
    }

    if (lesson.scene.length === 0 && unit && unit.order !== UNIT_0_ORDER) {
      errors.push({ file, at: 'scene', message: 'a Lesson needs a Scene (only Unit 0 tone Lessons go without)' })
    }
    const checkSyllable = (key: string, at: string) => {
      if (!drillSyllable(key)) errors.push({ file, at, message: `"${key}" is not a Pinyin syllable with a tone digit 1–4 (ma3, nü3)` })
    }
    lesson.drills.tones.forEach((key, i) => checkSyllable(key, `drills.tones[${i}]`))
    lesson.drills.sounds.forEach((set, i) => {
      const syllable = uniqueness(errors, 'syllable in this set')
      set.forEach((key, j) => {
        checkSyllable(key, `drills.sounds[${i}][${j}]`)
        syllable(key, file, `drills.sounds[${i}][${j}]`)
      })
    })

    lesson.scene.forEach((line, i) => {
      const pinyin = pinyinError(line.hanzi, line.pinyin, dicts.cedict)
      if (pinyin) errors.push({ file, at: `scene[${i}].pinyin`, message: pinyin })
      checkRefs(line.items, `scene[${i}].items`)
    })
    lesson.newItems.forEach((id, i) => introduced(id, file, `newItems[${i}]`))
    checkRefs(lesson.newItems, 'newItems')
    const sentenceId = uniqueness(errors, 'tile sentence id')
    lesson.sentences.forEach((sentence, i) => {
      sentenceId(sentence.id, file, `sentences[${i}].id`)
      checkRefs(sentence.items, `sentences[${i}].items`)
    })
    lesson.pinned.forEach((exercise, i) => checkRefs(exercise.items, `pinned[${i}].items`))
    unit?.lessons.push(lesson)
  }
  for (const unit of units.values()) unit.lessons.sort((a, b) => a.order - b.order)

  // Stages and their budgets
  const stages: Stage[] = courseFile.stages.map((s, i) => {
    const stageUnits = [...units.values()].filter((u) => u.stage === s.stage).sort((a, b) => a.order - b.order)
    const newItems = stageUnits.flatMap((u) => u.lessons.flatMap((l) => l.newItems)).flatMap((id) => items[id] ?? [])
    for (const [kind, label] of [['words', 'Words'], ['phrases', 'Phrases']] as const) {
      const count = newItems.filter((item) => `${item.kind}s` === kind).length
      if (count > s.budget[kind]) {
        errors.push({
          file: 'course.yaml',
          at: `stages[${i}].budget.${kind}`,
          message: `Stage ${s.stage} introduces ${count} ${label}, over its budget of ${s.budget[kind]}`,
        })
      }
    }
    return { stage: s.stage, title: s.title, units: stageUnits }
  })

  if (errors.length > 0) return { course: undefined, errors }
  return { course: { stages, items }, errors: [] }
}
