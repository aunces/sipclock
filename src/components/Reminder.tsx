import type { ReminderToast } from '../lib/reminder'

interface ReminderProps {
  toast: ReminderToast | null
  onCheckIn: () => void
  onClose: () => void
}

export default function Reminder({ toast, onCheckIn, onClose }: ReminderProps) {
  if (!toast) return null
  const testSuccess = toast.kind === 'test'
  const confirmed = toast.kind === 'confirmed' || testSuccess

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 w-80 max-w-[calc(100vw-2.5rem)] rounded-2xl border border-sky-100 bg-white p-4 shadow-xl shadow-sky-200/70 ring-1 ring-sky-100"
    >
      <div className="flex items-start gap-3">
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
          confirmed ? 'bg-emerald-50 text-emerald-600' : 'bg-sky-50 text-sky-600'
        }`}>
          {confirmed ? '✓' : '!'}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-800">{testSuccess ? '测试成功' : confirmed ? '打卡成功' : '水刻 · 该喝水了'}</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {testSuccess ? '测试通知已触发，未修改打卡数据' : confirmed ? `${toast.point.time} 已打卡，继续保持` : toast.message}
          </p>
          {toast.note ? <p className="mt-1 text-xs leading-5 text-amber-600">{toast.note}</p> : null}
        </div>
        <button
          type="button"
          aria-label="关闭提醒"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 active:bg-slate-200"
        >
          ×
        </button>
      </div>
      {confirmed ? null : (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onCheckIn}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-medium text-white hover:bg-sky-600 active:bg-sky-700"
          >
            立即打卡
          </button>
        </div>
      )}
    </div>
  )
}
