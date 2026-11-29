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

  it('has a base-tone drill clip for 不 (bù, not the spoken bú) and 辣, forced through Pinyin', () => {
    const drill = (key: string) => plan.clips.find((c) => c.file === plan.manifest.syllables[key])?.segments
    expect(drill('bu4')).toEqual([{ text: 'bù', pinyin: 'bu4' }])
    expect(drill('la4')).toEqual([{ text: 'là', pinyin: 'la4' }])
    expect(plan.manifest.syllables.bu2).toBeUndefined()
  })

  it('speaks every Unit 0 drill syllable alone, forced to its tone through Pinyin', () => {
    const unit0 = course.stages[0].units.find((u) => u.id === 'pinyin')!
    const keys = unit0.lessons.flatMap((l) => [...l.drills.tones, ...l.drills.sounds.flat()])

    expect(keys.length).toBeGreaterThan(30)
    for (const key of keys) {
      const segments = plan.clips.find((c) => c.file === plan.manifest.syllables[key])?.segments
      expect(segments, key).toEqual([{ text: expect.any(String), pinyin: key }])
    }
  })

  it('speaks the Unit 0 sandhi Items from forced phonemes, with the natural rising first syllable', () => {
    const segments = (id: string) => plan.clips.find((c) => c.file === plan.manifest.items[id])?.segments
    expect(segments('keyi')).toEqual([{ text: '可以', phonemes: 'kʰɤ↗i↓' }])
    expect(segments('xishoujian')).toEqual([{ text: '洗手间', phonemes: 'ɕi↗ʂou↓ʨjɛ→n' }])
  })
})
