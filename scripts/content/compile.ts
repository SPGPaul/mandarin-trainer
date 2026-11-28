import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parse } from 'yaml'
import { parseDictionary, type Dictionaries } from './dictionary.ts'
import { validateCourse, type ContentError, type RawCourse, type ValidationResult } from './validate.ts'

/** The committed dictionary extracts, written by `npm run content:dicts`. */
export const DICTIONARY_FILES = {
  cedict: 'dictionaries/cc-cedict.u8',
  handedict: 'dictionaries/handedict.u8',
} as const

/** Every YAML file the Course is built from, relative to content/. */
export function contentFiles(dir: string): string[] {
  const lessons = existsSync(join(dir, 'units'))
    ? readdirSync(join(dir, 'units'), { recursive: true, encoding: 'utf8' })
        .filter((f) => /(^|[\\/])lesson-[^\\/]*\.yaml$/.test(f))
        .map((f) => `units/${f.replaceAll('\\', '/')}`)
        .sort()
    : []
  return ['course.yaml', 'items.yaml', ...lessons]
}

/** Reads the YAML content and dictionary extracts from `dir` (content/) and validates them. */
export function compileCourseDir(dir: string): ValidationResult {
  const errors: ContentError[] = []
  const read = (file: string): string | undefined => {
    try {
      return readFileSync(join(dir, file), 'utf8')
    } catch {
      errors.push({ file, at: '', message: 'file is missing' })
      return undefined
    }
  }
  const readYaml = (file: string): unknown => {
    const text = read(file)
    if (text === undefined) return undefined
    try {
      return parse(text)
    } catch (e) {
      errors.push({ file, at: '', message: `invalid YAML: ${(e as Error).message}` })
      return undefined
    }
  }

  const [courseFile, itemsFile, ...lessonFiles] = contentFiles(dir)
  const raw: RawCourse = {
    course: readYaml(courseFile),
    items: readYaml(itemsFile),
    lessons: lessonFiles.map((file) => ({ file, data: readYaml(file) })),
  }
  const cedict = read(DICTIONARY_FILES.cedict)
  const handedict = read(DICTIONARY_FILES.handedict)
  if (errors.length > 0) return { course: undefined, errors }

  const dicts: Dictionaries = { cedict: parseDictionary(cedict!), handedict: parseDictionary(handedict!) }
  return validateCourse(raw, dicts)
}

export function formatErrors(errors: ContentError[], dir?: string): string {
  return errors
    .map(({ file, at, message }) => `${dir ? relative(process.cwd(), join(dir, file)) : file}${at ? ` ${at}` : ''}: ${message}`)
    .join('\n')
}
