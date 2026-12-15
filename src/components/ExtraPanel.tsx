import type { ExtraDrink } from '../types'

interface ExtraPanelProps {
  extras: ExtraDrink[]
  consumedIds: string[]
  onToggle: (id: string) => void
  onCancel: (id: string) => void
}

export default function ExtraPanel({ extras, consumedIds, onToggle, onCancel }: ExtraPanelProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-md ring-1 ring-sky-100">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-800">额外饮品</h2>
        <p className="text-xs text-slate-400">左键标记已饮用 · 右键取消</p>
      </div>
      {extras.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-400">
          还没有额外饮品，展开下方「设置」添加，例如「牛奶 250」。
        </p>
      ) : (
        <div className="grid gap-2 sm:grid-cols-2 md:grid-cols-3" onContextMenu={(event) => event.preventDefault()}>
          {extras.map((extra) => {
            const consumed = consumedIds.includes(extra.id)
            return (
              <button
                key={extra.id}
                type="button"
                title="左键标记已饮用，右键取消"
                onClick={() => onToggle(extra.id)}
                onContextMenu={(event) => {
                  event.preventDefault()
                  onCancel(extra.id)
                }}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition active:scale-95 ${
                  consumed
                    ? 'border-cyan-500 bg-cyan-50 text-cyan-800 shadow-sm'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50'
                }`}
              >
                <span>
                  <span className="font-medium">{extra.name}</span>
                  <span className="ml-2 text-xs tabular-nums text-slate-400">{extra.amount} ml</span>
                </span>
                <span className="ml-2 shrink-0 text-xs">{consumed ? '✓ 已饮用' : '○ 未饮用'}</span>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
