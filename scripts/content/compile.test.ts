// @vitest-environment node
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { compileCourseDir } from './compile.ts'

const CONTENT = fileURLToPath(new URL('../../content', import.meta.url))

describe('compileCourseDir on the real content/', () => {
  it('is valid', () => {
    expect(compileCourseDir(CONTENT).errors).toEqual([])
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
