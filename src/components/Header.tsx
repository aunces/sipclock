import { progressPercent } from '../lib/time'

interface HeaderProps {
  bottleTotal: number
  totalAmount: number
  extrasTotal: number
  intakeTotal: number
  date: string
}

function formatDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  if (!year || !month || !day) return date
  const weekdays = ['日', '一', '二', '三', '四', '五', '六']
  const weekday = weekdays[new Date(year, month - 1, day).getDay()]
  return `${year}年${month}月${day}日 · 星期${weekday}`
}

export default function Header({ bottleTotal, totalAmount, extrasTotal, intakeTotal, date }: HeaderProps) {
  const percent = progressPercent(bottleTotal, totalAmount)
  const reached = totalAmount > 0 && bottleTotal >= totalAmount

  return (
    <header className="rounded-2xl bg-gradient-to-br from-sky-500 to-cyan-500 p-5 text-white shadow-lg shadow-sky-200">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-widest">水刻</h1>
          <p className="mt-1 text-sm text-sky-50/90">{formatDate(date)}</p>
        </div>
        <div className="text-right">
          <p className="text-sky-50">
            <span className="text-3xl font-bold tabular-nums">{Math.round(bottleTotal)}</span>
            <span className="ml-1 text-sm">/ {totalAmount} ml</span>
          </p>
          <p className="mt-1 text-sm text-sky-50/90">额外 {Math.round(extrasTotal)} ml · 总摄入 {Math.round(intakeTotal)} ml</p>
          <p className="mt-1 text-xs text-sky-50/80">{reached ? '已达标，继续保持' : `完成 ${percent}%`}</p>
        </div>
      </div>
      <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-white/30">
        <div className="h-full rounded-full bg-white transition-all duration-300" style={{ width: `${percent}%` }} />
      </div>
    </header>
  )
}
