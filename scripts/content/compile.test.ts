// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { compileCourseDir } from './compile.ts'

const CONTENT = fileURLToPath(new URL('../../content', import.meta.url))

describe('compileCourseDir on the real content/', () => {
  it('is valid', () => {
    expect(compileCourseDir(CONTENT).errors).toEqual([])
  })

  it('opens the path with Unit 0 Pinyin & tones: 3–4 tone Lessons without a Scene', () => {
    const course = compileCourseDir(CONTENT).course!
    const unit = course.stages[0].units[0]

    expect(unit).toMatchObject({ id: 'pinyin', order: 0 })
    expect(unit.lessons.length).toBeGreaterThanOrEqual(3)
    expect(unit.lessons.length).toBeLessThanOrEqual(4)
    for (const lesson of unit.lessons) {
      expect(lesson.scene).toEqual([])
      expect(lesson.drills.tones.length).toBeGreaterThan(0)
    }
  })

  it('drills the difficult sounds zh/ch/sh, j/q/x and ü against their look-alikes in Unit 0', () => {
    const unit = compileCourseDir(CONTENT).course!.stages[0].units[0]
    const sets = unit.lessons.flatMap((l) => l.drills.sounds)
    const initial = (key: string) => /^(zh|ch|sh|[a-zü]?)/.exec(key)![0]
    const contrasted = (a: string, b: string) =>
      sets.some((set) => set.some((k) => initial(k) === a) && set.some((k) => initial(k) === b))

    for (const [a, b] of [['zh', 'z'], ['ch', 'c'], ['sh', 's'], ['j', 'zh'], ['q', 'ch'], ['x', 'sh']]) {
      expect(contrasted(a, b), `${a} against ${b}`).toBe(true)
    }
    expect(sets.some((set) => set.some((k) => k.includes('ü')) && set.some((k) => /u\d$/.test(k)))).toBe(true)
  })

  it('holds the Unit 4 Food & drink sample Lesson from the prototype', () => {
    const course = compileCourseDir(CONTENT).course!
    const unit = course.stages.find((s) => s.stage === 1)!.units.find((u) => u.id === 'food-drink')!
    const lesson = unit.lessons[0]

    expect(lesson.newItems.map((id) => course.items[id].hanzi)).toEqual(['水', '茶', '我要', '这个', '不辣', '买单'])
    expect(lesson.scene.flatMap((line) => line.hanzi)).toContain('不辣，谢谢。我要茶。')
    expect(course.items.bula.pinyin).toBe('bú là')
    // Reviewed in this Lesson, introduced earlier in the Course.
    expect(course.items.xiexie.hanzi).toBe('谢谢')
    expect(course.items.nihao.hanzi).toBe('你好')
  })
})
