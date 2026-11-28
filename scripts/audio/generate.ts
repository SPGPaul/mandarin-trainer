// Generates the Kokoro audio for content/ into audio/:  npm run audio
// Only new or changed clips are rendered; see README "Audio" for the Python setup.
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { compileCourseDir, formatErrors } from '../content/compile.ts'
import { syncAudio, type Renderer } from './sync.ts'

const contentDir = resolve('content')
const audioDir = resolve('audio')

function python(): string {
  if (process.env.AUDIO_PYTHON) return process.env.AUDIO_PYTHON
  const venv = process.platform === 'win32' ? '.venv/Scripts/python.exe' : '.venv/bin/python'
  if (!existsSync(venv)) {
    console.error(`No Python venv at ${venv}. Set it up as described in README "Audio", or set AUDIO_PYTHON.`)
    process.exit(1)
  }
  return resolve(venv)
}

/** Hands the clips to scripts/audio/render.py (Kokoro) through a temporary jobs file. */
const kokoro: Renderer = async (clips, dir) => {
  const temp = mkdtempSync(join(tmpdir(), 'audio-jobs-'))
  const jobs = join(temp, 'jobs.json')
  writeFileSync(jobs, JSON.stringify(clips))
  try {
    const run = spawnSync(python(), [resolve('scripts/audio/render.py'), jobs, dir], {
      stdio: 'inherit',
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    })
    if (run.status !== 0) throw new Error(`render.py failed (${run.error?.message ?? `exit code ${run.status}`})`)
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}

const { course, errors } = compileCourseDir(contentDir)
if (course === undefined) {
  console.error(`Content has ${errors.length} error(s):\n${formatErrors(errors, contentDir)}`)
  process.exit(1)
}
const { generated, removed } = await syncAudio({ course, dir: audioDir, render: kokoro })
console.log(`Audio OK: ${generated.length} generated, ${removed.length} removed`)
