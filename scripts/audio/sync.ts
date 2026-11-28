import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Course } from '../../src/content/types.ts'
import { planAudio, type Clip } from './plan.ts'

/** Turns clips into MP3 files named `clip.file` inside `dir`. */
export type Renderer = (clips: Clip[], dir: string) => Promise<void>

export interface SyncResult {
  /** Files rendered in this run. */
  generated: string[]
  /** MP3 files no longer used by the Course, deleted in this run. */
  removed: string[]
}

/** The manifest's file name inside audio/. */
export const MANIFEST = 'manifest.json'

/**
 * Brings `dir` (audio/) in line with the Course: renders only the clips that don't exist yet,
 * deletes MP3s the Course no longer uses, then writes the manifest that leads from Item, Scene line and tile sentence ids to them.
 */
export async function syncAudio({ course, dir, render }: { course: Course; dir: string; render: Renderer }): Promise<SyncResult> {
  mkdirSync(dir, { recursive: true })
  const { clips, manifest } = planAudio(course)
  const missing = clips.filter((clip) => !existsSync(join(dir, clip.file)))
  if (missing.length > 0) await render(missing, dir)
  const used = new Set(clips.map((clip) => clip.file))
  const removed = readdirSync(dir).filter((file) => file.endsWith('.mp3') && !used.has(file))
  for (const file of removed) rmSync(join(dir, file))
  writeFileSync(join(dir, MANIFEST), `${JSON.stringify(manifest, null, 2)}\n`)
  return { generated: missing.map((clip) => clip.file), removed }
}
