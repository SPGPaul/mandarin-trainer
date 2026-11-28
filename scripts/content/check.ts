// Validates content/ without building the app:  npm run content:check
import { resolve } from 'node:path'
import { compileCourseDir, formatErrors } from './compile.ts'

const dir = resolve('content')
const { course, errors } = compileCourseDir(dir)
if (course === undefined) {
  console.error(`Content has ${errors.length} error(s):\n${formatErrors(errors, dir)}`)
  process.exit(1)
}
const lessons = course.stages.flatMap((s) => s.units.flatMap((u) => u.lessons)).length
console.log(`Content OK: ${Object.keys(course.items).length} Items, ${lessons} Lessons`)
