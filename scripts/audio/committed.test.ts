// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { compileCourseDir } from '../content/compile.ts'
import { planAudio } from './plan.ts'

const CONTENT = fileURLToPath(new URL('../../content', import.meta.url))
const AUDIO = fileURLToPath(new URL('../../audio', import.meta.url))

describe('the committed audio/', () => {
  const course = compileCourseDir(CONTENT).course!
  const plan = planAudio(course)

  it('matches content/ (run `npm run audio` after changing content)', () => {
    expect(JSON.parse(readFileSync(`${AUDIO}/manifest.json`, 'utf8'))).toEqual(plan.manifest)
    expect(plan.clips.filter((clip) => !existsSync(`${AUDIO}/${clip.file}`)).map((c) => c.text)).toEqual([])
  })

  it('speaks 不辣 as bú là through its override, alone and in the Scene', () => {
    const bula = plan.clips.find((c) => c.file === plan.manifest.items.bula)!
    const line = plan.clips.find((c) => c.text === '不辣，谢谢。我要茶。')!

    expect(bula.segments).toEqual([{ text: '不辣', phonemes: 'pu↗la↘' }])
    expect(line.segments[0]).toEqual({ text: '不辣', phonemes: 'pu↗la↘' })
    expect(plan.manifest.lines['food-drink-1']).toContain(line.file)
  })
})
