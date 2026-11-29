import type { Item } from '../../content/types.ts'

/** The one-time hint for third-tone sandhi (spec story 33), shown above the step. See sandhiHintSeen.ts. */
export function SandhiHint({ item }: { item: Item }) {
  return (
    <aside role="note" aria-labelledby="sandhi-hint" className="mb-4 rounded-2xl border border-accent bg-accent/10 p-3 text-sm">
      <p id="sandhi-hint" className="font-bold">
        Zwei dritte Töne
      </p>
      <p className="mt-1">
        In{' '}
        <span lang="zh-CN">
          {item.hanzi} ({item.pinyin})
        </span>{' '}
        treffen zwei dritte Töne aufeinander. Dann klingt der erste fast wie ein zweiter Ton. Die Pinyin schreibt trotzdem den
        dritten Ton.
      </p>
    </aside>
  )
}
