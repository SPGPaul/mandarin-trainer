// Looks up candidate Items while drafting a Unit (see content/DRAFTING.md):
//   npm run content:lookup -- 你好 再见 德国人
// For each headword it prints the HSK 3.0 level, the CC-CEDICT readings and English, and the
// HanDeDict German. It reads the full dictionaries from .cache/ (run `npm run content:dicts`
// once) and downloads the HSK 3.0 list into .cache/hsk/ on first use.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const CACHE = join(ROOT, '.cache')
const HSK_URL = 'https://raw.githubusercontent.com/ivankra/hsk30/master/hsk30.csv'

async function hskLevels(): Promise<Map<string, string>> {
  const file = join(CACHE, 'hsk', 'hsk30.csv')
  if (!existsSync(file)) {
    console.log(`Downloading ${HSK_URL}`)
    const response = await fetch(HSK_URL)
    if (!response.ok) throw new Error(`${HSK_URL}: HTTP ${response.status}`)
    mkdirSync(join(CACHE, 'hsk'), { recursive: true })
    writeFileSync(file, await response.text())
  }
  const levels = new Map<string, string>()
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/).slice(1)) {
    // ID,Simplified,Traditional,Pinyin,POS,Level,...  — Simplified may list variants: 爸爸|爸
    const [, simplified, , , , level] = line.split(',')
    for (const word of simplified?.split('|') ?? []) if (word && !levels.has(word)) levels.set(word, level)
  }
  return levels
}

function entries(name: 'cedict' | 'handedict'): Map<string, string[]> {
  const file = join(CACHE, 'dictionaries', `${name}.u8`)
  if (!existsSync(file)) {
    console.error(`${file} is missing; run \`npm run content:dicts\` once to download it.`)
    process.exit(1)
  }
  const map = new Map<string, string[]>()
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^\S+ (\S+) (\[[^\]]*\] .*)$/.exec(line)
    if (!match) continue
    const [, simplified, rest] = match
    map.set(simplified, [...(map.get(simplified) ?? []), rest])
  }
  return map
}

const words = process.argv.slice(2)
if (words.length === 0) {
  console.error('Usage: npm run content:lookup -- <hanzi> [<hanzi> …]')
  process.exit(1)
}
const [levels, cedict, handedict] = [await hskLevels(), entries('cedict'), entries('handedict')]
for (const word of words) {
  console.log(`\n${word}  HSK ${levels.get(word) ?? '—'}`)
  for (const entry of cedict.get(word) ?? ['(not in CC-CEDICT)']) console.log(`  CEDICT    ${entry}`)
  for (const entry of handedict.get(word) ?? ['(not in HanDeDict)']) console.log(`  HanDeDict ${entry}`)
}
