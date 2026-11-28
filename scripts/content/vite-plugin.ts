import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import type { Course } from '../../src/content/types.ts'
import { compileCourseDir, formatErrors } from './compile.ts'

const ID = 'virtual:course'
const RESOLVED = '\0virtual:course'

/**
 * Compiles content/ into the Course and serves it as `virtual:course`.
 * Any content error fails the build (and the dev server start), whether or not the app imports it yet.
 */
export function coursePlugin(contentDir = 'content'): Plugin {
  const dir = resolve(contentDir)
  let course: Course | undefined

  function compile(): Course {
    const result = compileCourseDir(dir)
    if (result.course === undefined) {
      throw new Error(`Content has ${result.errors.length} error(s):\n${formatErrors(result.errors, dir)}`)
    }
    return result.course
  }

  return {
    name: 'mandarin-course',
    buildStart() {
      course = compile()
    },
    resolveId(id) {
      return id === ID ? RESOLVED : undefined
    },
    load(id) {
      if (id !== RESOLVED) return undefined
      course ??= compile()
      return `export default ${JSON.stringify(course)}`
    },
    configureServer(server) {
      server.watcher.add(dir)
      server.watcher.on('change', (file) => {
        if (!resolve(file).startsWith(dir)) return
        try {
          course = compile()
        } catch (e) {
          server.config.logger.error((e as Error).message)
          return
        }
        const module = server.moduleGraph.getModuleById(RESOLVED)
        if (module) server.moduleGraph.invalidateModule(module)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}
