import type { Segment, SegmentKey } from '../types'

interface TimelineProps {
  segments: Segment[]
  checkedIds: string[]
  onToggle: (id: string) => void
  onCancel: (id: string) => void
  message: string
}

const emptyText: Record<SegmentKey, string> = {
  morning: '当前时段没有打卡点，可调整设置。',
  lunch: '午休时段没有打卡点。',
  afternoon: '当前时段没有打卡点，可调整设置。',
}

export default function Timeline({ segments, checkedIds, onToggle, onCancel, message }: TimelineProps) {
  return (
    <section className="rounded-2xl bg-white p-5 shadow-md ring-1 ring-sky-100">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-slate-800">今日时间轴</h2>
        <p className="text-xs text-slate-400">左键打卡 / 再点取消 · 右键取消</p>
      </div>
      {message ? <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-600">{message}</p> : null}
      {segments.length === 0 ? (
        <p className="rounded-lg bg-slate-50 p-6 text-center text-sm text-slate-400">
          时间设置无效，暂不生成打卡点。请展开下方设置调整。
        </p>
      ) : (
        <div className="space-y-5">
          {segments.map((segment) => (
            <div key={segment.key} onContextMenu={(event) => event.preventDefault()}>
              <h3 className="mb-2 text-sm font-medium text-sky-700">{segment.label}</h3>
              {segment.points.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-400">{emptyText[segment.key]}</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
                  {segment.points.map((point) => {
                    const done = checkedIds.includes(point.id)
                    return (
                      <button
                        key={point.id}
                        type="button"
                        title="左键打卡，右键取消"
                        onClick={() => onToggle(point.id)}
                        onContextMenu={(event) => {
                          event.preventDefault()
                          onCancel(point.id)
                        }}
                        className={`flex flex-col items-center rounded-xl border px-2 py-3 text-sm transition active:scale-95 ${
                          done
                            ? 'border-sky-500 bg-sky-500 text-white shadow-md shadow-sky-200'
                            : 'border-sky-100 bg-sky-50 text-slate-600 hover:border-sky-300 hover:bg-sky-100'
                        }`}
                      >
                        <span className="font-semibold tabular-nums">{point.time}</span>
                        <span className="mt-1 text-xs">{done ? '✓ 已打卡' : '○ 未打卡'}</span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
