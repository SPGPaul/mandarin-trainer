// The Lesson engine: pure and UI-independent. It turns a Lesson into its steps
// (Scene → cards to learn from → Exercises → missed Exercises once → Role-play), takes answers, and grades the session.
import type { Course, Item, Lesson, PinnedExercise, SceneLine } from '../content/types.ts'
import type { CardState } from '../progress/scheduler.ts'
import { drillSyllable, drillSyllables, markTone, thirdTonesMeet, type DrillSyllable, type Tone } from './pinyin.ts'

export type Exercise =
  /** Hear an Item, pick its German. `options` are Item ids. */
  | { kind: 'listen'; item: string; options: string[]; items: string[] }
  /**
   * Hear one syllable alone, pick its base tone. `options` are the four toned spellings.
   * The syllable is from an Item, or authored in a Unit 0 tone Lesson (no `item`).
   */
  | { kind: 'tone'; item?: string; syllable: DrillSyllable; options: string[]; items: string[] }
  /** Hear one of a set of similar syllables (zhī, chī, shī) alone, pick which. `options` are their toned spellings. */
  | { kind: 'sound'; syllable: DrillSyllable; options: string[]; items: string[] }
  /** Given the German, build the Chinese from Item tiles. `answer` and `bank` are Item ids. */
  | { kind: 'tiles-zh'; sentence: string; german: string; answer: string[]; bank: string[]; items: string[] }
  /** Given the Chinese (audio and text), build the German from word tiles. */
  | { kind: 'tiles-de'; sentence: string; answer: string[]; bank: string[]; items: string[] }
  /** Match each Item's characters to its German. */
  | { kind: 'match'; items: string[] }

/** One Role-play turn: the other speaker's line (if any), then the Learner picks their answer. */
export interface RolePlayTurn {
  /** Index into the Scene of the other speaker's line, or undefined when the Learner speaks first. */
  prompt?: number
  /** Index into the Scene of the Learner's line that answers. */
  line: number
  /** Scene line indices to choose from, the answer among them. */
  options: number[]
  items: string[]
}

/** A card to learn from before the Exercises; it takes no answer. */
export type LearnCard =
  /** One new Item: characters with Pinyin, German, audio. */
  | { kind: 'item'; item: string }
  /** The four tones, with a tone Lesson's drill syllables (each once, by tone) to hear. */
  | { kind: 'tones'; syllables: DrillSyllable[] }
  /** A tone Lesson's sets of similar syllables, to hear side by side. */
  | { kind: 'sounds'; sets: DrillSyllable[][] }

export type Step =
  | { type: 'scene' }
  | { type: 'learn'; card: LearnCard }
  | { type: 'exercise'; exercise: Exercise; retry: boolean }
  | { type: 'role-play'; turn: RolePlayTurn }
  | { type: 'done' }

export type Grade = 'again' | 'hard' | 'good'

interface Outcome {
  correct: boolean
  hint: boolean
  ms: number
}

export interface LessonRun {
  lesson: Lesson
  steps: Step[]
  index: number
  /** A review session of due Items rather than a Lesson from the path. */
  review: boolean
  redo: boolean
  /** Step index → how its answer went. */
  outcomes: Record<number, Outcome>
  /** Items whose faded Pinyin the Learner revealed: a hint, so they are graded Hard at best. */
  revealed: string[]
}

export interface StartOptions {
  /** Source of randomness in [0, 1); defaults to Math.random. */
  random?: () => number
  /** The Learner finished this Lesson before: it earns redo XP. */
  redo?: boolean
  /** The Learner's due Items, most overdue first; up to REVIEW_IN_LESSON of them are mixed into the Lesson. */
  review?: string[]
}

const MAX_EXERCISES = 15
const TONE_DRILLS = 3
const MATCH_PAIRS = 5
/** At most this many due Items from earlier Lessons are mixed into a Lesson. */
export const REVIEW_IN_LESSON = 3
/** At most this many due Items make one review session; the rest wait for the next one. */
export const REVIEW_SIZE = 20

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

function lessonItemIds(lesson: Lesson): string[] {
  const ids = [...lesson.newItems, ...lesson.scene.flatMap((l) => l.items), ...lesson.sentences.flatMap((s) => s.items)]
  return [...new Set(ids)]
}

/** Up to `count` other Items as wrong options, the Lesson's own first, never two with the same German. */
function distractors(target: Item, lesson: Lesson, course: Course, count: number, random: () => number): string[] {
  const own = shuffle(lessonItemIds(lesson), random)
  const rest = shuffle(Object.keys(course.items), random)
  const chosen: string[] = []
  const germans = new Set([target.german])
  for (const id of [...own, ...rest]) {
    const item = course.items[id]
    if (chosen.length === count) break
    if (id === target.id || germans.has(item.german)) continue
    chosen.push(id)
    germans.add(item.german)
  }
  return chosen
}

const words = (german: string) => german.split(/\s+/).filter(Boolean)

function listen(item: Item, lesson: Lesson, course: Course, random: () => number): Exercise {
  const options = shuffle([item.id, ...distractors(item, lesson, course, 2, random)], random)
  return { kind: 'listen', item: item.id, options, items: [item.id] }
}

/** A tone drill on one syllable of an Item, or on an authored syllable of its own (no Item). */
function tone(item: Item | undefined, syllable: DrillSyllable): Exercise {
  const letters = syllable.key.slice(0, -1)
  const options = ([1, 2, 3, 4] as Tone[]).map((t) => markTone(letters, t))
  return item
    ? { kind: 'tone', item: item.id, syllable, options, items: [item.id] }
    : { kind: 'tone', syllable, options, items: [] }
}

function tilesZh(sentence: Lesson['sentences'][number], lesson: Lesson, random: () => number): Exercise {
  const others = shuffle(lessonItemIds(lesson).filter((id) => !sentence.items.includes(id)), random).slice(0, 2)
  return {
    kind: 'tiles-zh',
    sentence: sentence.id,
    german: sentence.german,
    answer: sentence.items,
    bank: shuffle([...sentence.items, ...others], random),
    items: [...new Set(sentence.items)],
  }
}

function tilesDe(sentence: Lesson['sentences'][number], lesson: Lesson, random: () => number): Exercise {
  const answer = words(sentence.german)
  const pool = lesson.sentences.filter((s) => s.id !== sentence.id).flatMap((s) => words(s.german))
  const others = shuffle([...new Set(pool)].filter((w) => !answer.includes(w)), random).slice(0, 2)
  return {
    kind: 'tiles-de',
    sentence: sentence.id,
    answer,
    bank: shuffle([...answer, ...others], random),
    items: [...new Set(sentence.items)],
  }
}

function pinnedExercise(pin: PinnedExercise, lesson: Lesson, course: Course, random: () => number): Exercise | undefined {
  const item = course.items[pin.items[0]]
  const sentence = lesson.sentences.find((s) => s.items.join() === pin.items.join())
  switch (pin.type) {
    case 'listen':
      return listen(item, lesson, course, random)
    case 'tone': {
      const syllable = drillSyllables(item)[0]
      return syllable && tone(item, syllable)
    }
    case 'tiles-zh':
      return sentence && tilesZh(sentence, lesson, random)
    case 'tiles-de':
      return sentence && tilesDe(sentence, lesson, random)
    case 'match':
      return { kind: 'match', items: pin.items }
  }
}

const sameExercise = (a: Exercise, b: Exercise) => a.kind === b.kind && a.items.join() === b.items.join()

/**
 * The Practice part: pinned Exercises first, then generated ones, interleaved by kind; match pairs last.
 * A listen-and-pick for each mixed-in due Item is spread among them.
 */
function practice(lesson: Lesson, course: Course, review: string[], random: () => number): Exercise[] {
  const newItems = lesson.newItems.map((id) => course.items[id])
  const listens = newItems.map((item) => listen(item, lesson, course, random))
  const tones = shuffle(
    newItems.flatMap((item) => {
      const syllable = drillSyllables(item)[0]
      return syllable ? [tone(item, syllable)] : []
    }),
    random,
  ).slice(0, TONE_DRILLS)
  const tiles = lesson.sentences.map((s, i) => (i % 2 === 0 ? tilesZh(s, lesson, random) : tilesDe(s, lesson, random)))
  const toneDrills = shuffle(
    lesson.drills.tones.flatMap((key) => {
      const syllable = drillSyllable(key)
      return syllable ? [tone(undefined, syllable)] : []
    }),
    random,
  )
  const soundDrills = lesson.drills.sounds.flatMap((set): Exercise[] => {
    const syllables = set.flatMap((key) => drillSyllable(key) ?? [])
    if (syllables.length < 2) return []
    const heard = syllables[Math.floor(random() * syllables.length)]
    return [{ kind: 'sound', syllable: heard, options: shuffle(syllables.map((s) => s.pinyin), random), items: [] }]
  })
  const queues = [listens, tones, tiles, toneDrills, soundDrills]
  const mixed: Exercise[] = []
  while (queues.some((q) => q.length > 0)) for (const q of queues) if (q.length > 0) mixed.push(q.shift()!)
  const matchItems = shuffle(lesson.newItems, random).slice(0, MATCH_PAIRS)
  if (matchItems.length >= 2) mixed.push({ kind: 'match', items: matchItems })

  const pinned = lesson.pinned.flatMap((pin) => pinnedExercise(pin, lesson, course, random) ?? [])
  const generated = mixed.filter((e) => !pinned.some((p) => sameExercise(p, e)))
  const own = new Set(lessonItemIds(lesson))
  const reviews = review
    .filter((id) => course.items[id] && !own.has(id))
    .slice(0, REVIEW_IN_LESSON)
    .map((id) => listen(course.items[id], lesson, course, random))
  const room = MAX_EXERCISES - reviews.length
  const all = [...pinned, ...generated]
  // Make room by dropping generated tone drills on Items first, then trim from the end.
  while (all.length > room) {
    const drop = all.findLastIndex((e) => e.kind === 'tone' && e.item !== undefined && !pinned.includes(e))
    if (drop < 0) break
    all.splice(drop, 1)
  }
  // Keep the match pairs when trimming to the maximum.
  const match = all.findLast((e) => e.kind === 'match')
  const rest = all.filter((e) => e !== match).slice(0, match ? room - 1 : room)
  reviews.forEach((e, i) => rest.splice(Math.round(((i + 1) * rest.length) / (reviews.length + 1)) + i, 0, e))
  return match ? [...rest, match] : rest
}

/** One turn per Learner line; the other speaker's line just before it is the prompt. */
function rolePlay(scene: SceneLine[], random: () => number): RolePlayTurn[] {
  const learnerLines = scene.flatMap((l, i) => (l.learner ? [i] : []))
  return learnerLines.map((i) => {
    const others = shuffle(
      learnerLines.filter((j) => j !== i && scene[j].hanzi !== scene[i].hanzi),
      random,
    ).slice(0, 2)
    const prompt = i > 0 && !scene[i - 1].learner ? i - 1 : undefined
    return { prompt, line: i, options: shuffle([i, ...others], random), items: scene[i].items }
  })
}

/** Learn before practice: a tone Lesson's tones and sounds, then every new Item, in order. */
function learnCards(lesson: Lesson): LearnCard[] {
  const cards: LearnCard[] = []
  const toned = [...new Set(lesson.drills.tones)].flatMap((key) => drillSyllable(key) ?? [])
  if (toned.length > 0) cards.push({ kind: 'tones', syllables: toned.sort((a, b) => a.tone - b.tone) })
  const sets = lesson.drills.sounds.map((set) => set.flatMap((key) => drillSyllable(key) ?? [])).filter((set) => set.length >= 2)
  if (sets.length > 0) cards.push({ kind: 'sounds', sets })
  for (const item of lesson.newItems) cards.push({ kind: 'item', item })
  return cards
}

export function startLesson(course: Course, lessonId: string, options: StartOptions = {}): LessonRun {
  const random = options.random ?? Math.random
  const lesson = course.stages.flatMap((s) => s.units.flatMap((u) => u.lessons)).find((l) => l.id === lessonId)
  if (!lesson) throw new Error(`No Lesson ${lessonId}`)
  const steps: Step[] = [
    ...(lesson.scene.length > 0 ? [{ type: 'scene' } as const] : []),
    ...learnCards(lesson).map((card) => ({ type: 'learn', card }) as const),
    ...practice(lesson, course, options.review ?? [], random).map((exercise) => ({ type: 'exercise', exercise, retry: false }) as const),
    ...rolePlay(lesson.scene, random).map((turn) => ({ type: 'role-play', turn }) as const),
  ]
  return { lesson, steps, index: 0, review: false, redo: options.redo ?? false, outcomes: {}, revealed: [] }
}

/**
 * A review session of due Items (most overdue first, at most REVIEW_SIZE): a listen-and-pick for
 * each, then match pairs. It is run, answered and graded like a Lesson, but earns no Lesson XP.
 */
export function startReview(course: Course, due: string[], options: Pick<StartOptions, 'random'> = {}): LessonRun {
  const random = options.random ?? Math.random
  const items = [...new Set(due)].filter((id) => course.items[id]).slice(0, REVIEW_SIZE)
  const lesson: Lesson = {
    id: 'review',
    unit: 'review',
    stage: 1,
    order: 0,
    title: 'Wiederholen',
    scene: [],
    newItems: items,
    sentences: [],
    pinned: [],
    drills: { tones: [], sounds: [] },
  }
  const exercises: Exercise[] = shuffle(items, random).map((id) => listen(course.items[id], lesson, course, random))
  const matchItems = shuffle(items, random).slice(0, MATCH_PAIRS)
  if (matchItems.length >= 2) exercises.push({ kind: 'match', items: matchItems })
  const steps: Step[] = exercises.map((exercise) => ({ type: 'exercise', exercise, retry: false }))
  return { lesson, steps, index: 0, review: true, redo: false, outcomes: {}, revealed: [] }
}

export function current(run: LessonRun): Step {
  return run.steps[run.index] ?? { type: 'done' }
}

export function next(run: LessonRun): LessonRun {
  return { ...run, index: Math.min(run.index + 1, run.steps.length) }
}

/**
 * What the Learner answered: the chosen option (listen: an Item id, tone: a toned spelling),
 * the tiles in order, the Items they mismatched while matching pairs, or the Scene line they said.
 */
export type Answer = { choice: string } | { tiles: string[] } | { mismatched: string[] } | { line: number }

export interface AnswerMeta {
  /** How long the Learner took. */
  ms: number
  /** They used a hint, such as revealing faded Pinyin. */
  hint?: boolean
}

function isCorrect(step: Step, given: Answer): boolean {
  if (step.type === 'role-play') return 'line' in given && given.line === step.turn.line
  if (step.type !== 'exercise') throw new Error(`A ${step.type} step takes no answer`)
  const e = step.exercise
  switch (e.kind) {
    case 'listen':
      return 'choice' in given && given.choice === e.item
    case 'tone':
    case 'sound':
      return 'choice' in given && given.choice === e.syllable.pinyin
    case 'tiles-zh':
    case 'tiles-de':
      return 'tiles' in given && given.tiles.join('\u0000') === e.answer.join('\u0000')
    case 'match':
      return 'mismatched' in given && given.mismatched.length === 0
  }
}

/** Checks the answer to the current step. A missed first try comes back once, just before the Role-play. */
export function answer(run: LessonRun, given: Answer, meta: AnswerMeta): { run: LessonRun; correct: boolean } {
  const step = current(run)
  const correct = isCorrect(step, given)
  let steps = run.steps
  if (!correct && step.type === 'exercise' && !step.retry && run.outcomes[run.index] === undefined) {
    const at = steps.findIndex((s) => s.type === 'role-play')
    const retry: Step = { type: 'exercise', exercise: step.exercise, retry: true }
    steps = at < 0 ? [...steps, retry] : [...steps.slice(0, at), retry, ...steps.slice(at)]
  }
  const outcome: Outcome = { correct, hint: meta.hint ?? false, ms: meta.ms }
  return { run: { ...run, steps, outcomes: { ...run.outcomes, [run.index]: outcome } }, correct }
}

/** The Learner tapped an Item's faded Pinyin to see it, on any step: a hint for that Item. */
export function reveal(run: LessonRun, item: string): LessonRun {
  return run.revealed.includes(item) ? run : { ...run, revealed: [...run.revealed, item] }
}

export interface LessonResult {
  /** One grade per practised Item: Again = any mistake, Hard = hint used or slow, Good = clean. */
  grades: Record<string, Grade>
  /** Wrong answers in the whole Lesson, retries and Role-play included. */
  mistakes: number
  /** Lesson XP (0 for a review session). XP for reviewed Items is added when the session is saved. */
  xp: number
}

/** XP for finishing a Lesson: 10, +5 without mistakes; 5 for redoing a finished one. */
export const XP = { finish: 10, perfect: 5, redo: 5 } as const

function lessonXp(redo: boolean, mistakes: number): number {
  if (redo) return XP.redo
  return XP.finish + (mistakes === 0 ? XP.perfect : 0)
}

/** An answer slower than this makes its Items Hard. */
export const SLOW_MS = 15_000

function stepItems(step: Step): string[] {
  if (step.type === 'exercise') return step.exercise.items
  if (step.type === 'role-play') return step.turn.items
  if (step.type === 'learn' && step.card.kind === 'item') return [step.card.item]
  return []
}

export function result(run: LessonRun): LessonResult {
  const grades: Record<string, Grade> = {}
  let mistakes = 0
  for (const [index, outcome] of Object.entries(run.outcomes)) {
    if (!outcome.correct) mistakes++
    const grade: Grade = !outcome.correct ? 'again' : outcome.hint || outcome.ms > SLOW_MS ? 'hard' : 'good'
    for (const id of stepItems(run.steps[Number(index)])) grades[id] = worse(grades[id], grade)
  }
  for (const id of run.revealed) if (grades[id]) grades[id] = worse(grades[id], 'hard')
  return { grades, mistakes, xp: run.review ? 0 : lessonXp(run.redo, mistakes) }
}

const RANK: Record<Grade, number> = { again: 0, hard: 1, good: 2 }
const worse = (a: Grade | undefined, b: Grade): Grade => (a !== undefined && RANK[a] < RANK[b] ? a : b)

/**
 * The first Item of a step in which two third tones meet (你好), for the one-time hint that
 * the audio differs from the Pinyin. For the Scene step, its highlighted Items count.
 */
export function sandhiItem(course: Course, lesson: Lesson, step: Step): string | undefined {
  const ids = step.type === 'scene' ? lesson.scene.flatMap((l) => l.items) : stepItems(step)
  return ids.find((id) => course.items[id] && thirdTonesMeet(course.items[id]))
}

/** How far through the Lesson the Learner is, 0 to 1. */
export function progress(run: LessonRun): number {
  return run.steps.length === 0 ? 1 : run.index / run.steps.length
}

/**
 * Pinyin fades once an Item's card is in review and stable for this many days (FSRS stability).
 * With clean answers that is the first Lesson plus 2 reviews (the 10-minute step and the one
 * 2 days later); a mistake lowers the stability, and the Pinyin shows again until 3 clean reviews.
 */
export const FADE_STABILITY_DAYS = 10

/** The Items whose Pinyin fades: the Learner knows them well. */
export function fadedItems(cards: Record<string, CardState>): Set<string> {
  return new Set(
    Object.values(cards)
      .filter((card) => card.state === 'review' && card.stability >= FADE_STABILITY_DAYS)
      .map((card) => card.item),
  )
}
