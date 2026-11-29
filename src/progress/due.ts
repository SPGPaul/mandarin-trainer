import type { Progress } from '../backend/types.ts'
import type { Course } from '../content/types.ts'
import { dueItems } from './scheduler.ts'

/** The due Items of the Course (most overdue first), as the scheduler sees them now. */
export function dueInCourse(course: Course, progress: Progress, now = new Date()): string[] {
  return dueItems(progress.cards, now).filter((id) => course.items[id])
}
