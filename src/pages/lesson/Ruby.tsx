import { annotate } from '../../lesson/pinyin.ts'
import type { Item } from '../../content/types.ts'

/** A text with Pinyin above each character (Scene lines, sentences). */
export function RubyText({ hanzi, pinyin }: { hanzi: string; pinyin: string }) {
  return (
    <span lang="zh-CN">
      {annotate(hanzi, pinyin).map((part, i) =>
        part.pinyin === undefined ? (
          <span key={i}>{part.text}</span>
        ) : (
          <ruby key={i}>
            {part.text}
            <rt className="text-[0.45em] text-mute">{part.pinyin}</rt>
          </ruby>
        ),
      )}
    </span>
  )
}

/** An Item with its Pinyin above it, written as a whole (mǎidān over 买单, bú là over 不辣). */
export function ItemRuby({ item }: { item: Item }) {
  return (
    <ruby lang="zh-CN">
      {item.hanzi}
      <rt className="text-[0.45em] text-mute">{item.pinyin}</rt>
    </ruby>
  )
}
