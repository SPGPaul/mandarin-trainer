// @vitest-environment node
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Course, Item } from '../../src/content/types.ts'
import type { Clip } from './plan.ts'
import { syncAudio } from './sync.ts'

const ITEMS: Item[] = [
  { id: 'cha', hanzi: '茶', pinyin: 'chá', german: 'Tee', kind: 'word', level: 1, source: 'handedict' },
  { id: 'bula', hanzi: '不辣', pinyin: 'bú là', german: 'nicht scharf', kind: 'phrase', level: 'travel', source: 'ai', phonemes: 'pu↗la↘' },
]

function course(items: Item[] = ITEMS): Course {
  const scene = [{ speaker: 'Du', learner: true, hanzi: '不辣，谢谢。', pinyin: 'bú là, xièxie.', german: 'Nicht scharf, danke.', items: ['bula'] }]
  const lesson = { id: 'food-drink-1', unit: 'food-drink', stage: 1 as const, order: 1, scene, newItems: [], sentences: [], pinned: [], drills: { tones: [], sounds: [] } }
  return {
    items: Object.fromEntries(items.map((item) => [item.id, item])),
    stages: [{ stage: 1, title: 'Survival', units: [{ id: 'food-drink', stage: 1, order: 4, title: 'Essen', lessons: [lesson] }] }],
  }
}

/** Stands in for Kokoro: writes each clip's text as its "audio" and records what it was asked for. */
function fakeRenderer() {
  const rendered: Clip[] = []
  return {
    rendered,
    async render(clips: Clip[], dir: string) {
      for (const clip of clips) writeFileSync(join(dir, clip.file), clip.text)
      rendered.push(...clips)
    },
  }
}

const tempDir = () => mkdtempSync(join(tmpdir(), 'audio-'))
const readManifest = (dir: string) => JSON.parse(readFileSync(join(dir, 'manifest.json'), 'utf8'))

describe('syncAudio', () => {
  it('renders every clip once, then nothing on a re-run without content changes', async () => {
    const dir = tempDir()
    const kokoro = fakeRenderer()

    const first = await syncAudio({ course: course(), dir, render: kokoro.render })
    expect(kokoro.rendered.map((c) => c.text).sort()).toEqual(['bù', 'chá', 'là', '不辣', '不辣，谢谢。', '茶'])
    expect(first.generated).toHaveLength(6)

    kokoro.rendered.length = 0
    const second = await syncAudio({ course: course(), dir, render: kokoro.render })
    expect(kokoro.rendered).toEqual([])
    expect(second.generated).toEqual([])
  })

  it('writes the manifest that leads from ids to the rendered files', async () => {
    const dir = tempDir()
    await syncAudio({ course: course(), dir, render: fakeRenderer().render })

    const manifest = readManifest(dir)
    expect(readFileSync(join(dir, manifest.items.cha), 'utf8')).toBe('茶')
    expect(readFileSync(join(dir, manifest.lines['food-drink-1'][0]), 'utf8')).toBe('不辣，谢谢。')
  })

  it('after a content change, renders only the changed clip and removes the one no longer used', async () => {
    const dir = tempDir()
    const kokoro = fakeRenderer()
    await syncAudio({ course: course(), dir, render: kokoro.render })
    const oldTea = readManifest(dir).items.cha
    writeFileSync(join(dir, 'notes.txt'), 'not audio')

    kokoro.rendered.length = 0
    const changed = ITEMS.map((item) => (item.id === 'cha' ? { ...item, hanzi: '绿茶', pinyin: 'lǜchá' } : item))
    const result = await syncAudio({ course: course(changed), dir, render: kokoro.render })

    expect(kokoro.rendered.map((c) => c.text)).toEqual(['绿茶', 'lǜ'])
    expect(result.removed).toEqual([oldTea])
    const manifest = readManifest(dir)
    expect(readdirSync(dir).sort()).toEqual(
      [...Object.values(manifest.items), ...Object.values(manifest.syllables), manifest.lines['food-drink-1'][0], 'manifest.json', 'notes.txt'].sort(),
    )
  })
})
