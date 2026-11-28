// The compiled Course, as the app imports it from `virtual:course`.
// Source of truth is the YAML under content/; see scripts/content/validate.ts.

export type StageNumber = 1 | 2

/** HSK 3.0 level 1–6, the combined band "7-9", or a travel extra that is on no HSK list. */
export type ItemLevel = 1 | 2 | 3 | 4 | 5 | 6 | '7-9' | 'travel'

export interface Item {
  id: string
  hanzi: string
  /** Tone-marked; shows the spoken tone for 不 and 一 (bú là). */
  pinyin: string
  german: string
  kind: 'word' | 'phrase'
  level: ItemLevel
  /** Where the entry comes from, e.g. `handedict`, `tatoeba:#12345`, `ai`. */
  source: string
  /** Kokoro phonemes, used instead of the Hanzi for audio when a reading must be forced. */
  phonemes?: string
}

export interface SceneLine {
  speaker: string
  /** True for the Learner's own lines; they become the answers in the Role-play. */
  learner: boolean
  hanzi: string
  pinyin: string
  german: string
  /** New Items highlighted in this line. */
  items: string[]
}

/** An authored sentence for tile Exercises; its Chinese is the Items' Hanzi in order. */
export interface TileSentence {
  id: string
  items: string[]
  german: string
}

export type PinnedExerciseType = 'listen' | 'tone' | 'tiles-zh' | 'tiles-de' | 'match'

/** An authored Exercise that overrides generation. */
export interface PinnedExercise {
  type: PinnedExerciseType
  items: string[]
}

export interface Lesson {
  id: string
  unit: string
  stage: StageNumber
  order: number
  title?: string
  /** Empty only for tone Lessons in Unit 0. */
  scene: SceneLine[]
  newItems: string[]
  sentences: TileSentence[]
  pinned: PinnedExercise[]
}

export interface Unit {
  id: string
  stage: StageNumber
  order: number
  title: string
  lessons: Lesson[]
}

export interface Stage {
  stage: StageNumber
  title: string
  units: Unit[]
}

export interface Course {
  stages: Stage[]
  items: Record<string, Item>
}
