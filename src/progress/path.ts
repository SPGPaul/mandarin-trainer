// The lesson path: one order over the whole Course (Stage → Unit → Lesson). Finished Lessons are done
// and stay open for a redo; the first unfinished one is next; everything after it is locked.
import type { Course } from '../content/types.ts'

export type LessonStatus = 'done' | 'next' | 'locked'

export function lessonStatus(course: Course, completed: Iterable<string>): Record<string, LessonStatus> {
  const done = new Set(completed)
  const status: Record<string, LessonStatus> = {}
  let nextFound = false
  for (const stage of course.stages) {
    for (const unit of stage.units) {
      for (const lesson of unit.lessons) {
        if (done.has(lesson.id)) status[lesson.id] = 'done'
        else if (!nextFound) {
          status[lesson.id] = 'next'
          nextFound = true
        } else status[lesson.id] = 'locked'
      }
    }
  }
  return status
}
