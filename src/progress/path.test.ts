import { describe, expect, it } from 'vitest'
import type { Course, Lesson, StageNumber } from '../content/types.ts'
import { lessonStatus } from './path.ts'

const lesson = (id: string, unit: string, stage: StageNumber, order: number): Lesson => ({
  id,
  unit,
  stage,
  order,
  scene: [],
  newItems: [],
  sentences: [],
  pinned: [],
})

// Stage 1: hello (a1, a2), food (b1); Stage 2: talk (c1).
const course: Course = {
  items: {},
  stages: [
    {
      stage: 1,
      title: 'Survival',
      units: [
        { id: 'hello', stage: 1, order: 1, title: 'Hallo', lessons: [lesson('a1', 'hello', 1, 1), lesson('a2', 'hello', 1, 2)] },
        { id: 'food', stage: 1, order: 4, title: 'Essen', lessons: [lesson('b1', 'food', 1, 1)] },
      ],
    },
    { stage: 2, title: 'Konversation', units: [{ id: 'talk', stage: 2, order: 1, title: 'Small talk', lessons: [lesson('c1', 'talk', 2, 1)] }] },
  ],
}

describe('the lesson path', () => {
  it('starts with only the first Lesson of the Course open', () => {
    expect(lessonStatus(course, [])).toEqual({ a1: 'next', a2: 'locked', b1: 'locked', c1: 'locked' })
  })

  it('marks finished Lessons done and unlocks the one after them, across Units and Stages', () => {
    expect(lessonStatus(course, ['a1', 'a2'])).toEqual({ a1: 'done', a2: 'done', b1: 'next', c1: 'locked' })
    expect(lessonStatus(course, ['a1', 'a2', 'b1'])).toEqual({ a1: 'done', a2: 'done', b1: 'done', c1: 'next' })
  })

  it('keeps a Lesson finished out of order done, and the first unfinished one is next', () => {
    expect(lessonStatus(course, ['b1'])).toEqual({ a1: 'next', a2: 'locked', b1: 'done', c1: 'locked' })
  })

  it('has no next Lesson once every Lesson is done', () => {
    expect(Object.values(lessonStatus(course, ['a1', 'a2', 'b1', 'c1']))).toEqual(['done', 'done', 'done', 'done'])
  })
})
