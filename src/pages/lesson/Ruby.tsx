import { annotate } from '../../lesson/pinyin.ts'
import type { Item } from '../../content/types.ts'
import { RevealPinyin, useFading } from './Fading.tsx'

const RT = 'text-[0.45em] text-mute'

/**
 * A text with Pinyin above each character (Scene lines, sentences). The Pinyin of `items` that
 * have faded is hidden over their characters until the Learner reveals it.
 */
export function RubyText({ hanzi, pinyin, items = [] }: { hanzi: string; pinyin: string; items?: Item[] }) {
  const { faded } = useFading()
  const parts = annotate(hanzi, pinyin)
  // annotate gives one part per character, unless it could not split the Pinyin; then nothing fades.
  const hidden = parts.length > 1 ? items.filter((item) => faded(item.id)) : []
  const startsAt = (i: number, item: Item) =>
    parts
      .slice(i, i + [...item.hanzi].length)
      .map((p) => p.text)
      .join('') === item.hanzi
  const out = []
  for (let i = 0; i < parts.length; ) {
    const item = hidden.find((it) => startsAt(i, it))
    if (item) {
      out.push(
        <ruby key={i}>
          {item.hanzi}
          <rt className={RT}>
            <RevealPinyin item={item.id} hanzi={item.hanzi} />
          </rt>
        </ruby>,
      )
      i += [...item.hanzi].length
      continue
    }
    const part = parts[i]
    out.push(
      part.pinyin === undefined ? (
        <span key={i}>{part.text}</span>
      ) : (
        <ruby key={i}>
          {part.text}
          <rt className={RT}>{part.pinyin}</rt>
        </ruby>
      ),
    )
    i++
  }
  return <span lang="zh-CN">{out}</span>
}

/** An Item with its Pinyin above it, written as a whole (mǎidān over 买单, bú là over 不辣); hidden once faded. */
export function ItemRuby({ item }: { item: Item }) {
  const { faded } = useFading()
  return (
    <ruby lang="zh-CN">
      {item.hanzi}
      <rt className={RT}>{faded(item.id) ? <RevealPinyin item={item.id} hanzi={item.hanzi} /> : item.pinyin}</rt>
    </ruby>
  )
}
