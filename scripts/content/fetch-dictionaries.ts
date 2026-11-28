// Downloads CC-CEDICT and HanDeDict into .cache/dictionaries/ (gitignored, ~75 MB raw) and
// writes the committed extracts in content/dictionaries/: only the entries whose headword
// occurs in the content's Chinese text. The build validates against those extracts offline.
//
// Run after adding or changing Chinese text in content/:  npm run content:dicts
//   --refresh  download again even if a cached copy exists

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'
import { parse } from 'yaml'
import { contentFiles, DICTIONARY_FILES } from './compile.ts'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const CONTENT = join(ROOT, 'content')
const CACHE = join(ROOT, '.cache', 'dictionaries')

const SOURCES = {
  cedict: {
    url: 'https://www.mdbg.net/chinese/export/cedict/cedict_1_0_ts_utf-8_mdbg.txt.gz',
    licence: 'CC BY-SA 4.0',
  },
  handedict: {
    url: 'https://handedict.zydeo.net/api/export/download/handedict.u8.gz',
    licence: 'CC BY-SA 3.0 (file header) / 2.0 DE (website)',
  },
} as const

async function download(name: keyof typeof SOURCES, refresh: boolean): Promise<string> {
  const cached = join(CACHE, `${name}.u8`)
  if (!refresh && existsSync(cached)) return readFileSync(cached, 'utf8')
  const { url } = SOURCES[name]
  console.log(`Downloading ${url}`)
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
  // HanDeDict starts with a byte-order mark, which would hide its header comments.
  const text = gunzipSync(Buffer.from(await response.arrayBuffer())).toString('utf8').replace(/^﻿/, '')
  mkdirSync(CACHE, { recursive: true })
  writeFileSync(cached, text)
  return text
}

/** Every run of Han characters in the content YAML. */
function chineseText(): string[] {
  const runs = new Set<string>()
  const walk = (value: unknown) => {
    if (typeof value === 'string') for (const run of value.match(/\p{Script=Han}+/gu) ?? []) runs.add(run)
    else if (Array.isArray(value)) value.forEach(walk)
    else if (value && typeof value === 'object') Object.values(value).forEach(walk)
  }
  for (const file of contentFiles(CONTENT)) walk(parse(readFileSync(join(CONTENT, file), 'utf8')))
  return [...runs]
}

/** The dictionary's leading header comments, plus each entry whose headword occurs in `runs`. */
function extract(dictionary: string, runs: string[], name: keyof typeof SOURCES): string {
  const lines = dictionary.split(/\r?\n/)
  const firstEntry = lines.findIndex((line) => line !== '' && !line.startsWith('#'))
  const header = lines.slice(0, firstEntry).filter((line) => line.startsWith('#'))
  const entries = lines.slice(firstEntry).filter((line) => {
    const simplified = /^\S+ (\S+) \[/.exec(line)?.[1]
    return simplified !== undefined && runs.some((run) => run.includes(simplified))
  })
  const note = [
    `# Extract for this repo's content/, written by scripts/content/fetch-dictionaries.ts.`,
    `# Source: ${SOURCES[name].url}`,
    `# Licence: ${SOURCES[name].licence}. Only entries whose headword occurs in the content are kept.`,
    '#',
  ]
  return [...note, ...header, ...entries, ''].join('\n')
}

const refresh = process.argv.includes('--refresh')
const runs = chineseText()
for (const name of ['cedict', 'handedict'] as const) {
  const text = extract(await download(name, refresh), runs, name)
  const out = join(CONTENT, DICTIONARY_FILES[name])
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, text)
  console.log(`Wrote ${DICTIONARY_FILES[name]} (${text.split('\n').filter((l) => l && !l.startsWith('#')).length} entries)`)
}
